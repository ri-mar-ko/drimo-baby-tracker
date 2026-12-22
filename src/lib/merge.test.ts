import { describe, expect, it } from 'vitest';
import { closeSegments, duplicateTimers, isEntry, mergeEvents, profilePatch } from './merge';
import type { BabyEvent } from './types';

const sleep = (id: string, start: number, by: string, extra: Partial<BabyEvent> = {}): BabyEvent =>
	({
		id,
		type: 'sleep',
		start,
		end: null,
		data: {},
		createdBy: by,
		createdAt: start,
		updatedAt: start,
		...extra
	}) as BabyEvent;

describe('mergeEvents', () => {
	it('adds new entries and keeps the newer version of known ones', () => {
		const local = [sleep('a', 1, 'u1', { updatedAt: 5 })];
		const merged = mergeEvents(local, [
			sleep('a', 1, 'u1', { updatedAt: 3, end: 9 }),
			sleep('b', 2, 'u2')
		]);
		expect(merged).toHaveLength(2);
		expect(merged[0].end).toBeNull(); // older remote change ignored
		const merged2 = mergeEvents(local, [sleep('a', 1, 'u1', { updatedAt: 7, end: 9 })]);
		expect(merged2[0].end).toBe(9);
	});

	it('takes an id that is also the name of something every object has', () => {
		const ids = ['constructor', 'toString', 'hasOwnProperty', '__proto__'];
		const merged = mergeEvents(
			[],
			ids.map((id) => sleep(id, 1, 'u1'))
		);
		expect(merged.map((e) => e.id)).toEqual(ids);
		expect(
			mergeEvents(merged, [sleep('constructor', 1, 'u1', { updatedAt: 9, end: 4 })])[0].end
		).toBe(4);
	});

	it('leaves out what is not an entry, and keeps the rest', () => {
		const odd = [
			null,
			'text',
			{ id: 'no-type', start: 1, end: 1, updatedAt: 1, data: {} },
			sleep('newer-app', 1, 'u1', { type: 'teething' } as never),
			sleep('no-data', 1, 'u1', { data: null } as never),
			sleep('no-time', 1, 'u1', { updatedAt: undefined } as never),
			sleep('bad-feed', 1, 'u1', { type: 'feed', end: 5, data: { kind: 'breast' } } as never),
			sleep('odd-feed', 1, 'u1', { type: 'feed', end: 5, data: null } as never)
		] as unknown as BabyEvent[];
		const merged = mergeEvents([sleep('a', 1, 'u1')], [...odd, sleep('b', 2, 'u2')]);
		expect(merged.map((e) => e.id)).toEqual(['a', 'b']);
	});
});

describe('isEntry', () => {
	it('knows every kind of entry the app writes', () => {
		const feed = (data: object) => sleep('f', 1, 'u1', { type: 'feed', end: 5, data } as never);
		expect(isEntry(sleep('s', 1, 'u1'))).toBe(true);
		expect(isEntry(sleep('d', 1, 'u1', { deleted: true }))).toBe(true);
		expect(isEntry(feed({ kind: 'bottle', ml: 90, milk: 'formula' }))).toBe(true);
		expect(isEntry(feed({ kind: 'pump', ml: 60 }))).toBe(true);
		expect(isEntry(feed({ kind: 'breast', segments: [{ side: 'L', start: 1, end: null }] }))).toBe(
			true
		);
		expect(isEntry(feed({ kind: 'breast', segments: [null] }))).toBe(false);
	});
});

describe('duplicateTimers', () => {
	it('keeps the earliest running timer and only removes my own later ones', () => {
		const events = [sleep('mine', 200, 'u1'), sleep('hers', 100, 'u2')];
		expect(duplicateTimers(events, 'u1')).toEqual(['mine']);
		expect(duplicateTimers(events, 'u2')).toEqual([]);
	});

	it('covers tummy time too, separately from sleep', () => {
		const tummy = { type: 'tummy' } as Partial<BabyEvent>;
		const events = [
			sleep('mine', 200, 'u1', tummy),
			sleep('hers', 100, 'u2', tummy),
			sleep('asleep', 300, 'u1')
		];
		expect(duplicateTimers(events, 'u1')).toEqual(['mine']);
	});

	it('ignores finished and deleted timers', () => {
		const events = [
			sleep('a', 100, 'u2', { end: 150 }),
			sleep('b', 200, 'u1'),
			sleep('c', 300, 'u1', { deleted: true })
		];
		expect(duplicateTimers(events, 'u1')).toEqual([]);
	});
});

describe('closeSegments', () => {
	const feed = (
		end: number | null,
		segments: { side: 'L' | 'R'; start: number; end: number | null }[]
	) =>
		({
			id: 'f',
			type: 'feed',
			start: 0,
			end,
			data: { kind: 'breast', segments },
			createdBy: 'u1',
			createdAt: 0,
			updatedAt: 0
		}) as BabyEvent;

	it('ends a side still running in a finished feed with the feed', () => {
		// The other phone switched to R at 10; this one tapped Done at 15 without knowing.
		const e = closeSegments(
			feed(15, [
				{ side: 'L', start: 0, end: 10 },
				{ side: 'R', start: 10, end: null }
			])
		);
		expect(e.type === 'feed' && e.data.kind === 'breast' && e.data.segments[1].end).toBe(15);
	});

	it('never ends a side before it started', () => {
		const e = closeSegments(feed(5, [{ side: 'R', start: 10, end: null }]));
		expect(e.type === 'feed' && e.data.kind === 'breast' && e.data.segments[0].end).toBe(10);
	});

	it('leaves running feeds alone', () => {
		const running = feed(null, [{ side: 'L', start: 0, end: null }]);
		expect(closeSegments(running)).toBe(running);
	});

	it('is applied to incoming entries when merging', () => {
		const [e] = mergeEvents([], [feed(15, [{ side: 'L', start: 0, end: null }])]);
		expect(e.type === 'feed' && e.data.kind === 'breast' && e.data.segments[0].end).toBe(15);
	});
});

describe('profilePatch', () => {
	const base = {
		name: 'Adam',
		maxFeedGapMin: 180,
		napCapMin: 90,
		dailyItems: [{ id: 'a1', name: 'Probiotiká', remindMin: 540 }],
		enabledTypes: ['sleep', 'feed']
	};

	it('writes only what this phone changed', () => {
		// The other parent's napCapMin is not in it, so it isn't put back.
		expect(profilePatch(base, { ...base, maxFeedGapMin: 150 })).toEqual({
			set: { maxFeedGapMin: 150 },
			remove: []
		});
		expect(profilePatch(base, { ...base })).toEqual({ set: {}, remove: [] });
	});

	it('writes a changed list or object whole, and an added key', () => {
		const next = {
			...base,
			dailyItems: [...base.dailyItems, { id: 'b2', name: 'Železo' }],
			mobile: true
		};
		expect(profilePatch(base, next)).toEqual({
			set: { dailyItems: next.dailyItems, mobile: true },
			remove: []
		});
	});

	it('removes a deleted key, and one set to undefined', () => {
		const rest: Partial<typeof base> = { ...base };
		delete rest.napCapMin;
		expect(profilePatch(base, rest)).toEqual({ set: {}, remove: ['napCapMin'] });
		expect(profilePatch(base, { ...base, napCapMin: undefined })).toEqual({
			set: {},
			remove: ['napCapMin']
		});
	});

	it('ignores key order inside objects', () => {
		const a = { ...base, dailyItems: [{ name: 'Probiotiká', remindMin: 540, id: 'a1' }] };
		expect(profilePatch(base, a)).toEqual({ set: {}, remove: [] });
	});
});
