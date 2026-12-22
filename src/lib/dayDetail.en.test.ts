// The day view in English. The Slovak side is in dayDetail.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	ago,
	diaperRows,
	diaperTiles,
	feedRows,
	feedStory,
	feedTiles,
	fmt1,
	longSpan,
	nightStretchLine,
	range,
	sideFoot,
	sleepRows,
	sleepTiles,
	when
} from './dayDetail';
import { DAY, HOUR, MIN, addDays, atTime, startOfDay } from './format';
import { setLang } from './i18n';
import type { BabyEvent } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

// Thursday 29 October 2026.
const today = startOfDay(Date.UTC(2026, 9, 29, 12));
const at = (day: number, h: number, m = 0) => atTime(addDays(today, day), h, m);
let n = 0;
const meta = (t: number) => ({ id: `e${n++}`, createdBy: 'u', createdAt: t, updatedAt: t });
const sleep = (start: number, end: number | null): BabyEvent => ({
	...meta(start),
	type: 'sleep',
	start,
	end,
	data: {}
});
const feed = (start: number, min = 10, side: 'L' | 'R' = 'L'): BabyEvent => ({
	...meta(start),
	type: 'feed',
	start,
	end: start + min * MIN,
	data: { kind: 'breast', segments: [{ side, start, end: start + min * MIN }] }
});
const diaper = (start: number, wet = true, dirty = false): BabyEvent => ({
	...meta(start),
	type: 'diaper',
	start,
	end: start,
	data: { wet, dirty }
});
const base = (events: BabyEvent[], now: number, day = today) => ({
	events,
	day,
	now,
	ageDays: 60,
	nightStartHour: 21,
	nightEndHour: 7
});
const tile = (tiles: { label: string }[], label: string) =>
	tiles.find((t) => t.label === label) as
		{ label: string; value: string; sub?: string; delta?: string } | undefined;

describe('times and spans', () => {
	it('says when and how long ago', () => {
		const now = at(0, 10);
		expect(ago(now - 20_000, now)).toBe('now');
		expect(ago(now - 13 * MIN, now)).toBe('13 min ago');
		expect(ago(now - 22 * HOUR, now)).toBe('22 h ago');
		expect(ago(now - 73 * HOUR, now)).toBe('3 days ago');
		expect(when(at(0, 9), now)).toBe('09:00');
		expect(when(at(-1, 21, 10), now)).toBe('yesterday 21:10');
		expect(when(at(-3, 21, 10), now)).toBe('Mon 10/26 21:10');
		expect(longSpan(5 * HOUR)).toBe('5 h');
		expect(longSpan(28 * HOUR)).toBe('1 day 4 h');
		expect(longSpan(3 * DAY)).toBe('3 days');
		expect(range(70 * MIN, 90 * MIN)).toBe('1 h 10 – 1 h 30 min');
		expect(range(35 * MIN, 50 * MIN)).toBe('35 – 50 min');
		expect(fmt1(2.25)).toBe('2.3');
	});
});

describe('sleep', () => {
	it('rows and the tiles', () => {
		const week = [-5, -4, -3, -2, -1, 0].flatMap((d) => [
			sleep(at(d - 1, 21), at(d, 7)),
			sleep(at(d, 8, 10), at(d, 9)),
			sleep(at(d, 10, 30), at(d, 11))
		]);
		expect(
			sleepRows(base(week, at(0, 12)), {
				asleepSince: null,
				last: { start: at(0, 10, 30), end: at(0, 11) },
				around: { at: at(0, 13), kind: 'nap' }
			})
		).toEqual([
			{ label: 'Awake since', value: '11:00', rest: '1 h 00 min' },
			{ label: 'Last sleep', value: '30 min' },
			{ label: 'Usually awake for', value: '1 h 10 – 1 h 30 min' },
			{ label: 'Falls asleep around', value: '13:00' }
		]);
		expect(
			sleepRows(base(week, at(0, 12)), {
				asleepSince: at(0, 11, 40),
				last: null,
				sleepsFor: { ms: 40 * MIN, until: at(0, 12, 20) }
			})
		).toEqual([
			{ label: 'Asleep since', value: '11:40', rest: '20 min' },
			{ label: 'Usually lasts', value: '40 min', rest: 'until 12:20' }
		]);
		const tiles = sleepTiles({ ...base(week, at(0, 18)), band: [14, 17] });
		expect(tile(tiles, 'Naps')).toMatchObject({
			value: '2×',
			sub: '1 h 20 min total · usually 40 min each',
			delta: '→ same vs. yesterday at this time'
		});
		expect(tile(tiles, 'Last 24 h')?.sub).toBe('usually 14–17 h at this age');
		expect(tile(tiles, 'Longest night stretch')).toMatchObject({ sub: 'from 21:00' });
		expect(tile(tiles, 'Longest awake')?.sub).toBe('since 11:00, still awake');
		// an earlier day: bedtime, and the night against the night before
		const past = sleepTiles({ ...base(week, at(0, 18), addDays(today, -1)), band: [14, 17] });
		expect(tile(past, 'Bedtime')?.value).toBe('21:00');
		expect(tile(past, 'Longest night stretch')?.delta).toBe('→ same vs. the night before');
	});

	it('a baby too young for naps has sleeps', () => {
		const events = [sleep(at(-1, 10), at(-1, 11)), sleep(at(0, 9), at(0, 10))];
		const tiles = sleepTiles({ ...base(events, at(0, 18)), ageDays: 10, band: [14, 17] });
		expect(tile(tiles, 'Sleeps')).toMatchObject({
			value: '1×',
			sub: 'average 1 h 00 min',
			delta: '→ same vs. yesterday at this time'
		});
		expect(tile(tiles, 'Longest sleep')?.sub).toBe('from 09:00');
	});

	it('the longest stretch of the last nights', () => {
		const nights = [-2, -1, 0].flatMap((d, k) => [
			sleep(at(d - 1, 21), at(d, 0)),
			sleep(at(d, 0, 30), at(d, 4 + k))
		]);
		expect(nightStretchLine(base(nights, at(0, 12)))).toBe(
			'Longest stretch over the last 3 nights: 4 h 30 min on average, 5 h 30 min at most (last night).'
		);
		const older = [-2, -1, 0].flatMap((d, k) => [
			sleep(at(d - 1, 21), at(d, 0)),
			sleep(at(d, 0, 30), at(d, 6 - k))
		]);
		expect(nightStretchLine(base(older, at(0, 12)))).toBe(
			'Longest stretch over the last 3 nights: 4 h 30 min on average, 5 h 30 min at most (night before Tue 10/27).'
		);
	});
});

describe('feeding', () => {
	const events = [
		feed(at(-1, 21, 30)),
		feed(at(0, 2, 30)),
		feed(at(0, 5, 30)),
		feed(at(0, 8)),
		feed(at(0, 10, 30))
	];
	const limit = { maxFeedGapMin: 150, weightRegained: true, feedLimit: 'all' as const };

	it('the story: the night against the day and the gaps over the limit', () => {
		const story = feedStory({ ...base(events, at(0, 12)), limit, feedBand: [8, 12] })!;
		expect(story.title).toBe('Night and day');
		expect(story.hint).toBe('night 21:00 – 07:00');
		expect(story.band.map((f) => f.label)).toEqual(['longest night gap', 'at night', 'by day']);
		expect(story.lines[0]).toBe(
			'2 gaps today were over your limit of 2 h 30 min, the longest 5 h 00 min (21:30 – 02:30).'
		);
		expect(story.note).toBe(
			'Last 24 h: 5 feeds. 8–12 is typical at this age; every child is different.'
		);
		const one = feedStory({
			...base([feed(at(0, 6)), feed(at(0, 9, 30)), feed(at(0, 11))], at(0, 12)),
			limit,
			feedBand: null
		})!;
		expect(one.lines[0]).toBe(
			'1 gap today was over your limit of 2 h 30 min: 3 h 30 min (06:00 – 09:30).'
		);
		expect(one.note).toBe('Last 24 h: 3 feeds.');
		const calm = feedStory({
			...base([feed(at(0, 8)), feed(at(0, 10))], at(0, 12), addDays(today, 0)),
			limit,
			feedBand: null
		})!;
		expect(calm.lines[0]).toBe('All gaps today were within your limit of 2 h 30 min.');
		// an earlier day, with the band only
		const past = feedStory({
			...base([feed(at(-1, 8)), feed(at(-1, 10))], at(0, 12), addDays(today, -1)),
			limit,
			feedBand: [8, 12]
		})!;
		expect(past.lines[0]).toBe('All gaps that day were within your limit of 2 h 30 min.');
		expect(past.note).toBe(
			'8–12 feeds per 24 h are typical at this age; every child is different.'
		);
	});

	it('the average over the last nights', () => {
		const nights = [-4, -3, -2, -1, 0].flatMap((d) => [
			feed(at(d - 1, 22)),
			feed(at(d, 2)),
			feed(at(d, 9))
		]);
		const story = feedStory({
			...base(nights, at(0, 12)),
			limit: { ...limit, feedLimit: 'off' },
			feedBand: null
		})!;
		expect(story.lines).toEqual(['Last 5 nights: 1.6× a night on average.']);
	});

	it('rows: the last feed, the side, the deadline', () => {
		const now = at(0, 12);
		expect(
			feedRows(base(events, now), {
				last: at(0, 10, 30),
				runningSince: null,
				nextSide: 'R',
				latest: at(0, 13)
			})
		).toEqual([
			{ label: 'Last feed', value: '10:30', rest: '1 h 30 min ago' },
			{ label: 'Lasted', value: '10 min', rest: 'left' },
			{ label: 'Next', value: 'Right breast' },
			{ label: 'Feed by', value: '13:00', rest: 'in 1 h 00 min' }
		]);
		expect(
			feedRows(base(events, now), {
				last: at(0, 8),
				runningSince: null,
				nextSide: 'L',
				latest: at(0, 10, 30)
			}).slice(-2)
		).toEqual([
			{ label: 'Next', value: 'Left breast' },
			{ label: 'Time to feed', value: '10:30', rest: 'limit was' }
		]);
		expect(
			feedRows(base(events, now), {
				last: null,
				runningSince: at(0, 11, 50),
				nextSide: null,
				latest: null
			})
		).toEqual([{ label: 'Nursing since', value: '11:50', rest: '10 min' }]);
	});

	it('both sides, a bottle and the foot of the sides tile', () => {
		const both: BabyEvent = {
			...meta(at(0, 10)),
			type: 'feed',
			start: at(0, 10),
			end: at(0, 10, 18),
			data: {
				kind: 'breast',
				segments: [
					{ side: 'L', start: at(0, 10), end: at(0, 10, 10) },
					{ side: 'R', start: at(0, 10, 10), end: at(0, 10, 18) }
				]
			}
		};
		const rows = feedRows(base([both], at(0, 12)), {
			last: at(0, 10),
			runningSince: null,
			nextSide: null,
			latest: null
		});
		expect(rows[1]).toEqual({ label: 'Lasted', value: '18 min', rest: 'L 10 · R 8 min' });
		const bottle: BabyEvent = {
			...meta(at(0, 11)),
			type: 'feed',
			start: at(0, 11),
			end: at(0, 11),
			data: { kind: 'bottle', ml: 90, milk: 'formula' }
		};
		expect(
			feedRows(base([bottle], at(0, 12)), {
				last: at(0, 11),
				runningSince: null,
				nextSide: null,
				latest: null
			})[1]
		).toEqual({ label: 'Bottle', value: '90 ml' });
		const tiles = feedTiles(base([both, bottle], at(0, 12)));
		expect(tile(tiles, 'Bottle total')?.sub).toBe('1× · average 90 ml');
		expect(tile(tiles, 'Left / right')?.sub).toBe('L 10 min · R 8 min');
		expect(sideFoot(31 * MIN, 22 * MIN)).toEqual({
			icon: 'left',
			amount: 'Left +9 min',
			against: 'more than right'
		});
		expect(sideFoot(20 * MIN, 45 * MIN)).toMatchObject({
			amount: 'Right +25 min',
			against: 'more than left'
		});
		expect(sideFoot(20 * MIN, 20 * MIN)).toMatchObject({
			amount: 'Even',
			against: 'both sides the same'
		});
	});

	it('the tiles against yesterday and the usual', () => {
		const feeds = [
			...[-4, -3, -2, -1].flatMap((d) => [
				feed(at(d, 8), 10),
				feed(at(d, 11), 10),
				feed(at(d, 16), 15)
			]),
			feed(at(0, 8), 15),
			feed(at(0, 11), 15)
		];
		const tiles = feedTiles(base(feeds, at(0, 12)));
		expect(tile(tiles, 'Nursing total')).toMatchObject({
			value: '30 min',
			sub: 'usually 20 min by now',
			delta: '↑ 10 min vs. yesterday at this time'
		});
		expect(tile(tiles, 'Avg. feed')).toMatchObject({
			sub: 'per nursing',
			delta: '↑ 3 min vs. yesterday'
		});
		expect(tile(tiles, 'Avg. gap')).toMatchObject({
			sub: 'longest 16 h 00 min from 16:00',
			delta: '↑ 1 h 30 min vs. yesterday'
		});
		const past = feedTiles(base(feeds, at(1, 12)));
		expect(tile(past, 'Nursing total')).toMatchObject({
			sub: 'usually 35 min a day',
			delta: '↓ 5 min vs. the day before'
		});
		expect(tile(past, 'Avg. feed')?.delta).toBe('↑ 3 min vs. the day before');
		expect(tile(past, 'Avg. gap')?.delta).toBe('↑ 1 h 30 min vs. the day before');
		expect(tile(feedTiles(base([feed(at(0, 9))], at(0, 12))), 'Avg. gap')?.sub).toBe(
			'start to start'
		);
	});

	it('pumping is its own tile', () => {
		const pump: BabyEvent = {
			...meta(at(0, 9)),
			type: 'feed',
			start: at(0, 9),
			end: at(0, 9),
			data: { kind: 'pump', ml: 120 }
		};
		expect(tile(feedTiles(base([feed(at(0, 8)), pump], at(0, 12))), 'Pumping')).toMatchObject({
			value: '120 ml',
			sub: 'not counted as feeds'
		});
	});
});

describe('diapers', () => {
	const opts = { sex: 'f' as const, minWet: 6, dirtyMatters: false };

	it('rows: the last wet and the last dirty one', () => {
		const events = [diaper(at(-1, 21, 10), false, true), diaper(at(0, 8, 30))];
		expect(diaperRows(base(events, at(0, 10)))).toEqual([
			{ label: 'Last wet diaper', value: '08:30', rest: '1 h 30 min ago' },
			{ label: 'Last dirty diaper', value: 'yesterday 21:10', rest: '13 h ago' }
		]);
	});

	it('the tiles', () => {
		const events = [
			diaper(at(-1, 9)),
			diaper(at(-1, 11), true, true),
			diaper(at(-1, 15)),
			diaper(at(-1, 20)),
			diaper(at(0, 7)),
			diaper(at(0, 9)),
			diaper(at(0, 11))
		];
		const tiles = diaperTiles({ ...base(events, at(0, 12)), ...opts });
		expect(tile(tiles, 'Wet')?.delta).toBe('↑ 1 vs. yesterday at this time');
		expect(tile(tiles, 'Dirty')).toMatchObject({
			sub: '1× in the last 7 days',
			delta: '↓ 1 vs. yesterday at this time'
		});
		expect(tile(tiles, 'Wet in 24 h')).toMatchObject({ value: '5', sub: 'at least 6 at this age' });

		const usual = [
			...[-3, -2, -1].flatMap((d) => [diaper(at(d, 8)), diaper(at(d, 11)), diaper(at(d, 17))]),
			diaper(at(0, 8))
		];
		expect(tile(diaperTiles({ ...base(usual, at(0, 12)), ...opts }), 'Wet')?.sub).toBe(
			'usually 2 by now'
		);
		const past = diaperTiles({ ...base(usual, at(0, 12), addDays(today, -1)), ...opts });
		expect(tile(past, 'Wet')).toMatchObject({
			sub: 'at least 6 a day at this age',
			delta: '→ same vs. the day before'
		});
	});

	it('the longest pause between poos, without a his or her', () => {
		const events = [
			diaper(at(-5, 9), false, true),
			diaper(at(-4, 13), false, true),
			diaper(at(-2, 9), false, true)
		];
		expect(tile(diaperTiles({ ...base(events, at(0, 13)), ...opts }), 'Longest poop gap')).toEqual({
			label: 'Longest poop gap',
			value: '2 days 4 h',
			sub: 'longest in 14 days'
		});
	});
});
