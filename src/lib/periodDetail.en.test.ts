// The week and month view in English. The Slovak side is in periodDetail.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIN, addDays, atTime, startOfDay } from './format';
import { setLang } from './i18n';
import { diaperPeriod, feedPeriod, sleepPeriod } from './periodDetail';
import type { BabyEvent, PooColor } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

// Monday 16 November 2026, well clear of a clock change.
const monday = startOfDay(new Date(2026, 10, 16, 12).getTime());
const at = (day: number, h: number, m = 0) => atTime(addDays(monday, day), h, m);
let n = 0;
const meta = (t: number) => ({ id: `e${n++}`, createdBy: 'u', createdAt: t, updatedAt: t });
const sleep = (start: number, end: number): BabyEvent => ({
	...meta(start),
	type: 'sleep',
	start,
	end,
	data: {}
});
const feed = (start: number, min = 10): BabyEvent => ({
	...meta(start),
	type: 'feed',
	start,
	end: start + min * MIN,
	data: { kind: 'breast', segments: [{ side: 'L', start, end: start + min * MIN }] }
});
const bottle = (start: number, ml: number): BabyEvent => ({
	...meta(start),
	type: 'feed',
	start,
	end: start,
	data: { kind: 'bottle', ml, milk: 'formula' }
});
const diaper = (start: number, wet = true, dirty = false, color?: PooColor): BabyEvent => ({
	...meta(start),
	type: 'diaper',
	start,
	end: start,
	data: { wet, dirty, color }
});
const span = (from: number, length: number) =>
	Array.from({ length }, (_, k) => addDays(monday, from + k));
const base = (events: BabyEvent[], now: number) => ({
	events,
	days: span(0, 7),
	prevDays: span(-7, 7),
	now,
	ageDays: 70,
	nightStartHour: 21,
	nightEndHour: 7
});
/** The same over 30 days, against the 30 days before. */
const month = (events: BabyEvent[], now: number) => ({
	...base(events, now),
	days: span(0, 30),
	prevDays: span(-30, 30),
	ageDays: 120
});
const tile = (tiles: { label: string }[], label: string) =>
	tiles.find((x) => x.label === label) as
		{ value: string; sub?: string; delta?: string } | undefined;

describe('sleep', () => {
	// Each day: the night from 20:40 with one waking, and two naps.
	const days = (from: number, to: number, stretchH: number) =>
		Array.from({ length: to - from }, (_, k) => from + k).flatMap((d) => [
			sleep(at(d - 1, 20, 40), at(d - 1, 20, 40) + stretchH * 60 * MIN),
			sleep(at(d, 2, 30), at(d, 6, 30)),
			sleep(at(d, 8), at(d, 8, 40)),
			sleep(at(d, 12), at(d, 13))
		]);

	it('the nights as a story, with the chart', () => {
		const events = [...days(-7, 0, 4), ...days(0, 4, 5)];
		const { story, nightChart } = sleepPeriod(base(events, at(3, 18)));
		expect(story?.title).toBe('Nights');
		expect(story?.hint).toBe('average of 4 nights');
		expect(story?.band.map((b) => b.label)).toEqual(['night sleep', 'longest stretch', 'wake-ups']);
		expect(story?.note).toBe('Arrows: vs. last week.');
		expect(nightChart?.note).toBe(
			'average 5 h 00 min · at most 5 h 00 min (night before Mon 11/16)'
		);
		expect(nightChart?.detail[0]).toBe('longest stretch 5 h 00 min');
		expect(nightChart?.detail[6]).toBe('no night logged');
	});

	it('rows and tiles', () => {
		const { rows, tiles } = sleepPeriod(base([...days(-7, 0, 5), ...days(0, 6, 5)], at(5, 18)));
		expect(tile(tiles, 'Naps')).toMatchObject({
			value: 'avg 2×',
			sub: 'avg 1 h 40 min total a day',
			delta: '→ same vs. last week'
		});
		expect(tile(tiles, 'Nap length')).toMatchObject({
			value: '50 min',
			sub: 'from 40 min to 1 h 00 min',
			delta: '→ same vs. last week'
		});
		expect(rows).toEqual([
			{ label: 'Bedtime', value: '20:40' },
			{ label: 'Morning wake-up', value: '06:30' },
			{ label: 'Awake before sleep', value: '1 h 30 – 3 h 20 min' }
		]);
	});

	it('a month says "last month"', () => {
		const events = [...days(-30, 0, 4), ...days(0, 10, 5)];
		expect(sleepPeriod(month(events, at(9, 18))).story?.note).toBe('Arrows: vs. last month.');
	});
});

describe('feeding', () => {
	const limit = { maxFeedGapMin: 180, weightRegained: true, feedLimit: 'all' as const };
	// Each day: 22:00 the evening before, 03:00, 07:30, 10:30, 13:30, 16:30, 19:30.
	const days = (from: number, to: number) =>
		Array.from({ length: to - from }, (_, k) => from + k).flatMap((d) => [
			feed(at(d - 1, 22)),
			feed(at(d, 3)),
			feed(at(d, 7, 30)),
			feed(at(d, 10, 30)),
			feed(at(d, 13, 30)),
			feed(at(d, 16, 30)),
			feed(at(d, 19, 30))
		]);

	it('night and day, the longest night gap and the gaps over the limit', () => {
		const { rows, story, tiles } = feedPeriod({ ...base(days(0, 5), at(4, 20)), limit });
		expect(rows).toEqual([{ label: 'Longest night gap', value: '22:00 – 03:00' }]);
		expect(story?.title).toBe('Night and day');
		expect(story?.hint).toBe('averages · night 21:00 – 07:00');
		expect(story?.band.map((b) => b.label)).toEqual(['longest night gap', 'at night', 'by day']);
		expect(story?.lines[0]).toBe('Longest night gap: 5 h 00 min (night before Mon 11/16).');
		expect(story?.lines.at(-1)).toMatch(/^\d+ of \d+ gaps were over your limit of 3 h 00 min\.$/);
		expect(tile(tiles, 'Avg. nursing a day')?.value).toBe('1 h 10 min');
		expect(tile(tiles, 'Avg. feed')?.sub).toBe('per nursing');
		expect(tile(tiles, 'Avg. gap')?.sub).toMatch(/^longest 5 h 00 min · /);
		expect(tile(tiles, 'Left / right')?.sub).toBe('L 1 h 10 min · R 0 min a day');
		const loose = feedPeriod({
			...base(days(0, 5), at(4, 20)),
			limit: { ...limit, maxFeedGapMin: 360 }
		});
		expect(loose.story?.lines.at(-1)).toBe('All gaps were within your limit of 6 h 00 min.');
	});

	it('nights against the week before', () => {
		const same = feedPeriod({ ...base([...days(-7, 0), ...days(0, 5)], at(4, 20)), limit });
		expect(same.story?.lines[1]).toBe('About as many night feeds as last week.');
		// last week one more feed each night, at 01:00
		const more = [...days(-7, 0), ...[-7, -6, -5, -4, -3, -2, -1].map((d) => feed(at(d, 1)))];
		const fewer = feedPeriod({ ...base([...more, ...days(0, 5)], at(4, 20)), limit });
		expect(fewer.story?.lines[1]).toBe('1 fewer night feed on average than last week.');
		const tiles = feedPeriod({ ...base([...days(-7, 0), ...days(0, 5)], at(4, 20)), limit }).tiles;
		expect(tile(tiles, 'Avg. nursing a day')?.delta).toBe('→ same vs. last week');
	});

	it('bottles and pumping', () => {
		const pump: BabyEvent = {
			...meta(at(0, 9)),
			type: 'feed',
			start: at(0, 9),
			end: at(0, 9),
			data: { kind: 'pump', ml: 100 }
		};
		const { tiles } = feedPeriod({
			...base([bottle(at(0, 8), 90), bottle(at(0, 11), 110), pump], at(1, 12)),
			limit
		});
		expect(tile(tiles, 'Bottle a day')).toMatchObject({
			value: 'avg 200 ml',
			sub: 'avg 100 ml each'
		});
		expect(tile(tiles, 'Pumping')).toMatchObject({
			value: '100 ml',
			sub: 'for the period, not a feed'
		});
	});
});

describe('diapers', () => {
	it('the logged days, the days under the minimum and the flagged stools', () => {
		const events = [
			...[0, 1].flatMap((d) => [
				diaper(at(d, 7), true, true),
				...[10, 13, 16, 19, 22].map((h) => diaper(at(d, h)))
			]),
			...[8, 12, 16, 20].map((h) => diaper(at(3, h))),
			diaper(at(3, 9, 10), false, true, 'pale'),
			diaper(at(3, 11, 20), false, true, 'red')
		];
		const { story, tiles } = diaperPeriod(base(events, at(4, 12)));
		expect(story?.title).toBe('Wet and dirty');
		expect(story?.hint).toBe('from 3 logged days');
		expect(story?.band).toEqual([
			{ label: 'longest without poop', value: '2 days 2 h' },
			{ label: 'days with 6+ wet', value: '2 of 3' },
			{ label: 'days with poop', value: '3 of 3' }
		]);
		expect(story?.lines).toEqual([
			'Fewer than 6 wet: Thu 11/19 (4).',
			'Pale stool yesterday 09:10, Blood in stool yesterday 11:20.'
		]);
		expect(tile(tiles, 'Wet a day')).toMatchObject({
			value: 'avg 5.3',
			sub: '16 total in the period'
		});
		expect(tile(tiles, 'Dirty a day')?.sub).toBe('4 total in the period');
		expect(tile(tiles, 'Diapers a day')).toMatchObject({
			value: 'avg 6',
			sub: '18 total in the period'
		});
		expect(tile(tiles, 'Last dirty diaper')?.value).toBe('25 h ago');
	});

	it('a minimum that changes with age, and more days than shown', () => {
		// one wet diaper a day in the first week of life: the minimum climbs from 1 to 6
		const events = [0, 1, 2, 3, 4, 5].map((d) => diaper(at(d, 9)));
		const { story } = diaperPeriod({ ...base(events, at(6, 12)), ageDays: 6 });
		expect(story?.band[1]).toEqual({ label: 'days with enough wet', value: '1 of 6' });
		expect(story?.lines[0]).toBe(
			'Under the wet minimum: Thu 11/19 (1), Fri 11/20 (1), Sat 11/21 (1) and 2 more days.'
		);
	});

	it('a month against the month before', () => {
		const events = Array.from({ length: 60 }, (_, k) => k - 30).flatMap((d) => [
			diaper(at(d, 8)),
			diaper(at(d, 14), true, true)
		]);
		const { tiles } = diaperPeriod(month(events, at(29, 20)));
		expect(tile(tiles, 'Wet a day')?.delta).toBe('→ same vs. last month');
	});
});
