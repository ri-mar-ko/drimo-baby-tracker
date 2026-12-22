// The Overview hero and tiles in English. The Slovak side is in focusStats.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HOUR, MIN, addDays, startOfDay } from './format';
import { focusStats } from './focusStats';
import { setLang } from './i18n';
import { periodRange, shiftPeriod, type Period } from './periods';
import type { BabyEvent } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

// Monday 26 October 2026.
const mon = startOfDay(new Date(2026, 9, 26, 12).getTime());
const hm = (day: number, h: number, m = 0) => addDays(mon, day) + h * HOUR + m * MIN;
let n = 0;
const mk = (e: Partial<BabyEvent> & Pick<BabyEvent, 'type' | 'start'>): BabyEvent =>
	({
		id: `x${n++}`,
		end: e.start,
		data: {},
		createdBy: 'u',
		createdAt: e.start,
		updatedAt: e.start,
		...e
	}) as BabyEvent;
const breast = (start: number, mins: number) =>
	mk({
		type: 'feed',
		start,
		end: start + mins * MIN,
		data: { kind: 'breast', segments: [{ side: 'L', start, end: start + mins * MIN }] }
	});
const bottle = (start: number, ml: number) =>
	mk({ type: 'feed', start, data: { kind: 'bottle', ml, milk: 'formula' } });
const pump = (start: number, ml: number) => mk({ type: 'feed', start, data: { kind: 'pump', ml } });
const diaper = (start: number, dirty = false) =>
	mk({ type: 'diaper', start, data: { wet: true, dirty } });
const sleep = (start: number, end: number) => mk({ type: 'sleep', start, end });
const tummy = (start: number, mins: number) =>
	mk({ type: 'tummy', start, end: start + mins * MIN, data: {} });

function stats(
	type: 'sleep' | 'feed' | 'diaper' | 'tummy',
	period: Period,
	events: BabyEvent[],
	now: number,
	extra: { anchor?: number; ageDays?: number; mobile?: boolean } = {}
) {
	const anchor = extra.anchor ?? mon;
	const r = periodRange(period, anchor);
	const prev = periodRange(period, shiftPeriod(period, anchor, -1));
	const refLength = period === 'day' ? 7 : period === 'week' ? 28 : 90;
	return focusStats({
		type,
		period,
		events,
		days: r.days,
		prevDays: prev.days,
		refDays: Array.from({ length: refLength }, (_, k) => addDays(r.from, k - refLength)),
		now,
		ageDays: extra.ageDays ?? 60,
		nightStartHour: 21,
		nightEndHour: 7,
		mobile: extra.mobile
	});
}
const tile = (s: ReturnType<typeof focusStats>, label: string) =>
	s.tiles.find((t) => t.label === label);

describe('diapers', () => {
	// Tuesday: four by noon. Monday: three by noon, eight in all.
	const events = [
		...[2, 5, 8, 11].map((h) => diaper(hm(1, h))),
		...[3, 6, 9, 13, 15, 17, 20, 23].map((h) => diaper(hm(0, h)))
	];

	it('a running day against yesterday by this hour and the 7-day average', () => {
		const s = stats('diaper', 'day', events, hm(1, 12), { anchor: hm(1, 0), ageDays: 20 });
		expect(s.heroSub).toBe('4 diapers for the day');
		expect(s.comparisons).toEqual([
			'wet ↑ 1 vs. yesterday by this hour',
			'dirty → same',
			'wet ↑ 1 vs. 7-day average'
		]);
		expect(s.plainComparisons).toEqual(['dirty → same']);
		expect(tile(s, 'Wet')).toMatchObject({ sub: 'minimum 6 a day', delta: '↑ 1 vs. yesterday' });
		expect(tile(s, 'Dirty')?.sub).toBe('minimum 2 a day');
		expect(tile(s, 'Diapers total')?.value).toBe('4');
		expect(tile(s, 'Last dirty diaper')?.value).toBe('—');
	});

	it('an earlier day against the day before', () => {
		const s = stats('diaper', 'day', events, hm(3, 12), { anchor: hm(1, 0), ageDays: 20 });
		expect(s.comparisons[0]).toBe('wet ↓ 4 vs. the day before');
		expect(tile(s, 'Wet')?.delta).toBe('↓ 4 vs. the day before');
		expect(s.heroSub).toBe('4 diapers for the day');
		expect(
			stats('diaper', 'day', events.slice(3, 4), hm(3, 12), { anchor: hm(1, 0) }).heroSub
		).toBe('1 diaper for the day');
	});

	it('a week: averages, the days under the minimum, and today so far', () => {
		const week = [0, 1, 2].flatMap((d) => [
			...[8, 12, 16].map((h) => diaper(hm(d, h))),
			diaper(hm(d, 18), true)
		]);
		const s = stats('diaper', 'week', week, hm(3, 12), { ageDays: 60 });
		expect(s.heroSub).toBe('wet · dirty a day');
		expect(tile(s, 'Dirty')?.sub).toBe('usually fewer after week 6');
		expect(tile(s, 'Diapers total')?.sub).toBe('avg 4 a day');
		expect(tile(s, 'Days under minimum')).toMatchObject({
			value: '3 of 3',
			sub: 'fewer wet than the minimum'
		});
		expect(tile(s, 'Last dirty diaper')).toMatchObject({
			value: '18 h ago',
			sub: 'yesterday 18:00'
		});
		const partial = stats('diaper', 'week', [diaper(hm(0, 8))], hm(0, 12));
		expect(partial.heroSub).toBe('wet · dirty today so far');
		expect(tile(partial, 'Diapers total')?.sub).toBe('avg 1 today');
	});

	it('weeks and months against the period before and the longer average', () => {
		const all = Array.from({ length: 150 }, (_, k) => k - 120).flatMap((d) => [
			diaper(hm(d, 8)),
			diaper(hm(d, 14))
		]);
		const w = stats('diaper', 'week', all, hm(9, 12), { anchor: hm(0, 12) });
		expect(w.comparisons).toEqual([
			'wet → same vs. last week',
			'dirty → same',
			'wet → same vs. 4-week average'
		]);
		expect(tile(w, 'Wet')?.delta).toBe('→ same vs. last week');
		const m = stats('diaper', 'month', all, hm(40, 12), { anchor: hm(0, 12) });
		expect(m.comparisons[0]).toBe('wet → same vs. last month');
		expect(m.comparisons.at(-1)).toBe('wet → same vs. 3-month average');
		expect(tile(m, 'Wet')?.delta).toBe('→ same vs. last month');
	});
});

describe('sleep', () => {
	const events = [0, 1, 2].flatMap((d) => [
		sleep(hm(d - 1, 21), hm(d, 6)),
		sleep(hm(d, 10), hm(d, 11)),
		sleep(hm(d, 14), hm(d, 15, 30))
	]);

	it('a day', () => {
		const s = stats('sleep', 'day', events, hm(1, 20), { anchor: hm(1, 0) });
		expect(s.heroSub).toBe('sleep a day');
		expect(tile(s, 'At night')?.sub).toBe('by day 2 h 30 min');
		expect(tile(s, 'Longest stretch')?.sub).toBe('from 21:00');
		expect(tile(s, 'Sleeps')?.sub).toBe('');
		expect(tile(s, 'Avg. length')?.sub).toBe('per sleep');
		expect(tile(s, 'Longest awake')?.sub).toBe('between sleeps');
	});

	it('a week names the day of the longest stretch', () => {
		const s = stats('sleep', 'week', events, hm(3, 12));
		expect(tile(s, 'Longest stretch')?.sub).toBe('Mon, 10/26 from 21:00');
		expect(tile(s, 'Sleeps')?.sub).toBe('a day');
		expect(tile(s, 'At night')?.delta).toBe('↑ 5 h 00 min vs. last week');
		const partial = stats('sleep', 'week', [sleep(hm(0, 9), hm(0, 10))], hm(0, 12));
		expect(partial.heroSub).toBe('sleep today so far');
		expect(tile(partial, 'Sleeps')?.sub).toBe('today');
	});
});

describe('feeding', () => {
	it('a day', () => {
		const events = [
			breast(hm(0, 2), 20),
			bottle(hm(0, 5), 90),
			pump(hm(0, 6), 70),
			breast(hm(0, 8), 10)
		];
		const s = stats('feed', 'day', events, hm(0, 12));
		expect(s.heroSub).toBe('feeds a day');
		expect(tile(s, 'Avg. gap')?.sub).toBe('start to start');
		expect(tile(s, 'Longest gap')?.sub).toBe('from 02:00');
		expect(tile(s, 'Nursing total')?.value).toBe('30 min');
		expect(tile(s, 'Avg. feed')?.sub).toBe('nursing length');
		expect(tile(s, 'Left / right')?.sub).toBe('L 30 min · R 0 min');
		expect(tile(s, 'Bottle')).toMatchObject({ value: '90 ml', sub: '' });
		expect(tile(s, 'Pumping')).toMatchObject({ value: '70 ml', sub: 'not counted as feeds' });
	});

	it('a week, and today so far', () => {
		const events = [0, 1].flatMap((d) => [
			breast(hm(d, 2), 20),
			bottle(hm(d, 5), 90),
			breast(hm(d, 9), 10)
		]);
		const s = stats('feed', 'week', events, hm(2, 12));
		expect(s.heroSub).toBe('feeds a day');
		expect(tile(s, 'Nursing a day')?.value).toBe('30 min');
		expect(tile(s, 'Longest gap')?.sub).toBe('Mon, 10/26 from 09:00');
		expect(tile(s, 'Bottle')?.sub).toBe('in the period');
		const partial = stats('feed', 'week', [breast(hm(0, 2), 20)], hm(0, 12));
		expect(partial.heroSub).toBe('feeds today so far');
		expect(tile(partial, 'Nursing today')?.value).toBe('20 min');
	});
});

describe('tummy time', () => {
	// A day counts as logged by its other entries; tummy time alone can be a real zero.
	const events = [0, 1, 2].flatMap((d) => [
		tummy(hm(d, 10), 5),
		tummy(hm(d, 15), 5),
		diaper(hm(d, 9))
	]);

	it('sessions and the target for the age', () => {
		const s = stats('tummy', 'week', events, hm(3, 12), { ageDays: 20 });
		expect(s.heroSub).toBe('a day · target 10 min');
		expect(tile(s, 'Sessions')?.sub).toBe('a day');
		expect(tile(s, 'Avg. session')?.value).toBe('5 min');
		expect(tile(s, 'Longest session')?.value).toBe('5 min');
		expect(tile(s, 'Target for age')).toMatchObject({
			value: '10 min',
			sub: 'a day, in short sessions'
		});
		expect(tile(s, 'Days target met')?.value).toBe('3 of 3');
		const mobile = stats('tummy', 'week', events, hm(3, 12), { ageDays: 20, mobile: true });
		expect(mobile.heroSub).toBe('a day');
		const partial = stats('tummy', 'week', [tummy(hm(0, 10), 5)], hm(0, 12), { ageDays: 20 });
		expect(partial.heroSub).toBe('today so far · target 10 min');
	});
});
