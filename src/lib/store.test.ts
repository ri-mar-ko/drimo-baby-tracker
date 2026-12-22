import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BabyProfile, EventOf } from './types';

const cloud = vi.hoisted(() => ({
	connect: vi.fn(),
	putEvent: vi.fn(() => Promise.resolve()),
	patchEvent: vi.fn(() => Promise.resolve()),
	putProfile: vi.fn(() => Promise.resolve()),
	putEvents: vi.fn(() => Promise.resolve()),
	fetchEvents: vi.fn(() => Promise.resolve([]))
}));
vi.mock('./cloud', () => cloud);

import { store } from './store.svelte';

const MIN = 60_000;
const t0 = new Date(2026, 11, 10, 10, 0).getTime();

function demo(role: 'parent' | 'carer' | 'viewer' = 'parent') {
	store.useDemo();
	store.events = [];
	store.demoRole = role;
	store.toast = null;
}

const profile = (over: Partial<BabyProfile> = {}): BabyProfile => ({
	name: 'Adam',
	birthDate: '2026-10-05',
	feedingType: 'breast',
	weightRegained: true,
	maxFeedGapMin: 180,
	enabledTypes: ['sleep', 'feed'],
	nightStartHour: 21,
	nightEndHour: 7,
	...over
});

/** Cloud mode with a workspace from the server; returns its callbacks. */
function cloudWith(baby: BabyProfile, role: 'parent' | 'carer' | 'viewer' = 'parent') {
	let on!: { workspace: (ws: unknown) => void };
	cloud.connect.mockImplementation((_wid: string, callbacks: typeof on) => {
		on = callbacks;
		return () => {};
	});
	store.useCloud('w1', 'u1');
	on.workspace({
		name: 'Adam',
		createdBy: 'u1',
		memberIds: ['u1'],
		members: { u1: { name: 'Ja', initial: 'J', role } },
		baby
	});
	store.toast = null;
	return on;
}

const byId = (id: string) => store.events.find((e) => e.id === id)!;
const undo = () => store.toast!.undo!();

beforeEach(() => vi.clearAllMocks());

describe('remove', () => {
	it('does nothing for a viewer and says why, instead of "Deleted"', () => {
		demo();
		const id = store.add({ type: 'vitaminD', start: t0, end: t0, data: {} });
		store.demoRole = 'viewer';
		store.remove(id);
		expect(byId(id).deleted).toBeFalsy();
		expect(store.toast?.message).not.toBe('Vymazané');
		expect(store.toast?.undo).toBeUndefined();
	});
});

describe('eventsOn', () => {
	it('puts a sleep that ends exactly at midnight on its own day only', () => {
		demo();
		const midnight = new Date(2026, 11, 11).getTime();
		store.add({ type: 'sleep', start: midnight - 2 * 60 * MIN, end: midnight, data: {} });
		expect(store.eventsOn(midnight - 24 * 60 * MIN)).toHaveLength(1);
		expect(store.eventsOn(midnight)).toHaveLength(0);
		// A moment at midnight itself belongs to the new day.
		store.add({ type: 'vitaminD', start: midnight, end: midnight, data: {} });
		expect(store.eventsOn(midnight).map((e) => e.type)).toEqual(['vitaminD']);
	});
});

describe('timer starts and their undo', () => {
	it('"Fell asleep now" can be taken back: the sleep is gone', () => {
		demo();
		store.startSleep(t0);
		const id = store.activeSleep!.id;
		expect(store.toast?.message).toBe('Spánok spustený');
		undo();
		expect(byId(id).deleted).toBe(true);
		expect(store.activeSleep).toBeUndefined();
	});

	it('undo of a sleep start reopens the tummy time it ended, paused as it was', () => {
		demo();
		store.startTummy(t0);
		store.pauseTummy(t0 + 5 * MIN);
		const tummy = store.activeTummy!;
		store.startSleep(t0 + 8 * MIN);
		expect(store.activeTummy).toBeUndefined();
		undo();
		expect(store.activeSleep).toBeUndefined();
		expect(store.activeTummy?.id).toBe(tummy.id);
		expect(store.activeTummy?.data.pausedAt).toBe(t0 + 5 * MIN);
	});

	it('a started breast side has an undo that removes the feed', () => {
		demo();
		store.startSide('L', t0);
		const id = store.activeFeed!.id;
		expect(store.toast?.message).toBe('Kŕmenie spustené');
		undo();
		expect(byId(id).deleted).toBe(true);
	});

	it('undo of a feed start reopens the sleep and the tummy time it ended', () => {
		demo();
		store.startSleep(t0);
		const sleep = store.activeSleep!;
		store.startSide('R', t0 + 30 * MIN);
		expect(store.activeSleep).toBeUndefined();
		undo();
		expect(store.activeFeed).toBeUndefined();
		expect(store.activeSleep?.id).toBe(sleep.id);

		demo();
		store.startTummy(t0);
		store.startSide('L', t0 + 10 * MIN);
		expect(store.toast?.message).toBe('Kŕmenie spustené, pasenie koníkov uložené');
		undo();
		expect(store.activeFeed).toBeUndefined();
		expect(store.activeTummy).toBeDefined();
	});

	it('tummy time says it started and can be taken back', () => {
		demo();
		store.startTummy(t0);
		const id = store.activeTummy!.id;
		expect(store.toast?.message).toBe('Pasenie koníkov spustené');
		undo();
		expect(byId(id).deleted).toBe(true);
	});

	it('tummy time does not start during a breastfeed', () => {
		demo();
		store.startSide('L', t0);
		store.startTummy(t0 + MIN);
		expect(store.activeTummy).toBeUndefined();
		expect(store.activeFeed).toBeDefined();
		expect(store.toast?.message).toBe('Najprv ukonči kŕmenie');
	});

	it('"Discard" on a running timer has an undo', () => {
		demo();
		store.startSleep(t0);
		const id = store.activeSleep!.id;
		store.discardActive(id);
		expect(store.activeSleep).toBeUndefined();
		expect(store.toast?.message).toBe('Vymazané');
		undo();
		expect(store.activeSleep?.id).toBe(id);
	});
});

describe('stopSleep undo', () => {
	it('forgets how the baby woke, so a later end does not count it as a spontaneous wake', () => {
		demo();
		store.startSleep(t0);
		const id = store.activeSleep!.id;
		store.stopSleep(t0 + 40 * MIN, 'self');
		undo();
		expect(byId(id).end).toBeNull();
		expect((byId(id) as EventOf<'sleep'>).data.wokeBy).toBeUndefined();
		store.startSide('L', t0 + 60 * MIN);
		expect(byId(id).end).toBe(t0 + 60 * MIN);
		expect((byId(id) as EventOf<'sleep'>).data.wokeBy).toBeUndefined();
	});
});

describe('running-timer edits write only their fields', () => {
	it('wake cycle and tummy pause/resume patch `data`, not the whole entry', () => {
		cloudWith(profile());
		store.startSleep(t0);
		cloud.putEvent.mockClear();
		store.setWakeCycle(3);
		expect(cloud.patchEvent).toHaveBeenLastCalledWith('w1', expect.anything(), ['data']);

		store.add({ type: 'tummy', start: t0, end: null, data: {} });
		cloud.putEvent.mockClear();
		cloud.patchEvent.mockClear();
		store.pauseTummy(t0 + MIN);
		store.resumeTummy(t0 + 2 * MIN);
		expect(cloud.putEvent).not.toHaveBeenCalled();
		expect(cloud.patchEvent).toHaveBeenCalledTimes(2);
		expect(cloud.patchEvent.mock.calls.map((c) => (c as unknown[])[2])).toEqual([
			['data'],
			['data']
		]);
	});
});

describe('saveProfile', () => {
	it('puts a refused change back, so it does not show as saved (demo viewer)', () => {
		demo('viewer');
		const name = store.baby.name;
		store.baby.name = 'Max';
		store.saveProfile();
		expect(store.baby.name).toBe(name);
		expect(store.toast?.message).toBe('Nastavenia môžu meniť len rodičia');
	});

	it('puts a refused change back for a carer in the cloud, and writes nothing', () => {
		cloudWith(profile(), 'carer');
		store.baby.maxFeedGapMin = 120;
		store.baby.dailyItems = [{ id: 'x', name: 'Železo' }];
		store.saveProfile();
		expect(store.baby.maxFeedGapMin).toBe(180);
		expect(store.baby.dailyItems).toBeUndefined();
		expect(cloud.putProfile).not.toHaveBeenCalled();
	});

	it('writes only the keys changed since the last copy from the server', () => {
		const on = cloudWith(profile({ napCapMin: 90 }));
		store.baby.maxFeedGapMin = 150;
		store.saveProfile();
		expect(cloud.putProfile).toHaveBeenLastCalledWith('w1', {
			set: { maxFeedGapMin: 150 },
			remove: []
		});

		// The other parent changed the nap cap; then this phone clears its own setting.
		on.workspace({
			name: 'Adam',
			createdBy: 'u1',
			memberIds: ['u1'],
			members: { u1: { name: 'Ja', initial: 'J', role: 'parent' } },
			baby: profile({ napCapMin: 60, maxFeedGapMin: 150, morningWakeMin: 420 })
		});
		delete store.baby.morningWakeMin;
		store.saveProfile();
		expect(cloud.putProfile).toHaveBeenLastCalledWith('w1', {
			set: {},
			remove: ['morningWakeMin']
		});

		// Nothing changed: nothing written.
		cloud.putProfile.mockClear();
		store.saveProfile();
		expect(cloud.putProfile).not.toHaveBeenCalled();
	});
});

describe('restore', () => {
	const entry = (id: string, over: Record<string, unknown> = {}) =>
		({
			id,
			type: 'vitaminD',
			start: t0,
			end: t0,
			data: {},
			createdBy: 'u1',
			createdAt: t0,
			updatedAt: t0,
			...over
		}) as EventOf<'vitaminD'>;

	it('in the demo, adds the entries and brings a deleted one back', async () => {
		demo();
		store.events = [entry('a', { deleted: true, updatedAt: t0 + 1 })];
		const before = JSON.stringify(store.baby);
		await store.restore([entry('a', { updatedAt: t0 + 2 }), entry('b')], null);
		expect(store.live.map((e) => e.id).toSorted()).toEqual(['a', 'b']);
		expect(JSON.stringify(store.baby)).toBe(before);
	});

	it('takes the profile from the backup only when asked', async () => {
		demo();
		await store.restore([], profile({ name: 'Other', napCapMin: 75 }));
		expect(store.baby.name).toBe('Other');
		expect(store.baby.napCapMin).toBe(75);
	});

	it('in a family, writes to the server and saves the profile as a change', async () => {
		cloudWith(profile());
		const progress = vi.fn();
		await store.restore([entry('a')], profile({ maxFeedGapMin: 150 }), progress);
		expect(cloud.putEvents).toHaveBeenCalledWith('w1', [entry('a')], progress);
		expect(cloud.putProfile).toHaveBeenCalledWith('w1', {
			set: { maxFeedGapMin: 150 },
			remove: []
		});
	});

	it('is the parents’: a caregiver restores nothing', async () => {
		cloudWith(profile(), 'carer');
		await store.restore([entry('a')], profile({ name: 'Other' }));
		expect(cloud.putEvents).not.toHaveBeenCalled();
		expect(cloud.putProfile).not.toHaveBeenCalled();
		expect(store.baby.name).toBe('Adam');
	});

	it('reads the current entries from the server in a family', async () => {
		cloudWith(profile());
		await store.currentEvents();
		expect(cloud.fetchEvents).toHaveBeenCalledWith('w1');
	});
});

describe('the demo and the language', () => {
	// Node has no localStorage: a small stand-in for these tests only.
	beforeEach(() => {
		const data = new Map<string, string>();
		globalThis.localStorage = {
			getItem: (k: string) => data.get(k) ?? null,
			setItem: (k: string, v: string) => void data.set(k, v),
			removeItem: (k: string) => void data.delete(k)
		} as Storage;
	});
	afterEach(() => {
		delete (globalThis as { localStorage?: Storage }).localStorage;
	});

	it('starts the same sample family again when its text is in another language', () => {
		demo();
		store.resetDemo('older');
		store.add({ type: 'vitaminD', start: t0, end: t0, data: {} });
		const saved = JSON.parse(localStorage.getItem('drimo-demo-data')!);
		expect(saved).toMatchObject({ kind: 'older', lang: 'sk' });

		// Saved in English, opened in Slovak: the names would be in the wrong language.
		localStorage.setItem('drimo-demo-data', JSON.stringify({ ...saved, lang: 'en' }));
		store.useDemo();
		expect(store.events.some((e) => e.start === t0 && e.type === 'vitaminD')).toBe(false);
		expect(JSON.parse(localStorage.getItem('drimo-demo-data')!)).toMatchObject({
			kind: 'older',
			lang: 'sk'
		});
	});

	it('keeps a demo saved in this language, and one saved before the language was noted', () => {
		demo();
		store.resetDemo('newborn');
		const id = store.add({ type: 'vitaminD', start: t0, end: t0, data: {} });
		store.useDemo();
		expect(store.events.some((e) => e.id === id)).toBe(true);

		const saved = JSON.parse(localStorage.getItem('drimo-demo-data')!);
		delete saved.lang;
		delete saved.kind;
		localStorage.setItem('drimo-demo-data', JSON.stringify(saved));
		store.useDemo();
		expect(store.events.some((e) => e.id === id)).toBe(true);
	});
});
