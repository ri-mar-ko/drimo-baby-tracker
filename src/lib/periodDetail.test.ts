import { describe, expect, it } from 'vitest';
import { MIN, addDays, atTime, startOfDay } from './format';
import { diaperPeriod, feedPeriod, sleepPeriod } from './periodDetail';
import type { BabyEvent } from './types';

// A Monday well clear of a clock change: the week is 16.–22. 11. 2026.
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
const diaper = (start: number, wet = true, dirty = false, color?: 'pale'): BabyEvent => ({
	...meta(start),
	type: 'diaper',
	start,
	end: start,
	data: { wet, dirty, color }
});
const week = (from: number) => Array.from({ length: 7 }, (_, k) => addDays(monday, from + k));
const base = (events: BabyEvent[], now: number) => ({
	events,
	days: week(0),
	prevDays: week(-7),
	now,
	ageDays: 70,
	nightStartHour: 21,
	nightEndHour: 7
});
const tile = (tiles: { label: string }[], label: string) =>
	tiles.find((x) => x.label === label) as
		{ value: string; sub?: string; delta?: string } | undefined;

describe('sleep over a week', () => {
	// Each day: the night from 20:40 with one waking, and two naps.
	const days = (from: number, to: number, stretchH: number) =>
		Array.from({ length: to - from }, (_, k) => from + k).flatMap((d) => [
			sleep(at(d - 1, 20, 40), at(d - 1, 20, 40) + stretchH * 60 * MIN),
			sleep(at(d, 2, 30), at(d, 6, 30)),
			sleep(at(d, 8), at(d, 8, 40)),
			sleep(at(d, 12), at(d, 13))
		]);

	it('the nights as a story: averages, the wakings, the best stretch and the change', () => {
		const events = [...days(-7, 0, 4), ...days(0, 4, 5)];
		const { story, nightChart } = sleepPeriod(base(events, at(3, 18)));
		expect(story?.hint).toBe('priemer z 4 nocí');
		// each number with its change against last week; the wakings stay grey
		expect(story?.band).toEqual([
			{
				label: 'spánok v noci',
				value: '9 h 00 min',
				trend: { dir: 'up', amount: '1 h 00 min', plain: false }
			},
			{
				label: 'najdlhší úsek',
				value: '5 h 00 min',
				trend: { dir: 'up', amount: '1 h 00 min', plain: false }
			},
			{ label: 'prebudenia', value: '1×', trend: { dir: 'same', amount: '0', plain: true } }
		]);
		expect(story?.lines).toEqual([]);
		expect(story?.note).toBe('Šípky: oproti minulému týždňu.');
		// the chart: one value a night, nothing for the nights still to come
		expect(nightChart?.hours).toEqual([5, 5, 5, 5, null, null, null]);
		expect(nightChart?.note).toBe('priemer 5 h 00 min · najviac 5 h 00 min (noc na po 16. 11.)');
	});

	it('no arrows when the period before lies before naps and nights are told apart', () => {
		const events = [...days(-7, 0, 4), ...days(0, 4, 5)];
		// 45 days old at the end of this week: last week the baby was under six weeks
		const { story } = sleepPeriod({ ...base(events, at(3, 18)), ageDays: 45 });
		expect(story?.band.every((b) => b.trend === undefined)).toBe(true);
		expect(story?.note).toBe(undefined);
	});

	it('rows and tiles: bedtime, morning, time awake; naps a day and how long a nap is', () => {
		const { rows, tiles } = sleepPeriod(base(days(0, 6, 5), at(5, 18)));
		// five whole days are over; the bedtime at 20:40 is not a nap
		expect(tile(tiles, 'Zdriemnutia')).toMatchObject({
			value: 'Ø 2×',
			sub: 'spolu Ø 1 h 40 min za deň',
			// nothing logged the week before: nothing to compare with
			delta: undefined
		});
		const both = sleepPeriod(base([...days(-7, 0, 5), ...days(0, 6, 5)], at(5, 18)));
		expect(tile(both.tiles, 'Zdriemnutia')?.delta).toBe('→ rovnako oproti min. týždňu');
		expect(tile(both.tiles, 'Dĺžka zdriemnutia')?.delta).toBe('→ rovnako oproti min. týždňu');
		expect(tile(tiles, 'Dĺžka zdriemnutia')).toMatchObject({
			value: '50 min',
			sub: 'od 40 min do 1 h 00 min'
		});
		// bedtime and morning by the clock; up 1 h 30 min before the first nap, 3 h 20 min before the second
		expect(rows).toEqual([
			{ label: 'Večer zaspáva', value: '20:40' },
			{ label: 'Ráno sa budí', value: '06:30' },
			{ label: 'Pred spánkom hore', value: '1 h 30 – 3 h 20 min' }
		]);
	});

	it('says nothing from two nights, and nothing before a day and night rhythm', () => {
		expect(sleepPeriod(base(days(0, 2, 5), at(1, 18))).story).toBe(null);
		expect(sleepPeriod({ ...base(days(0, 5, 5), at(4, 18)), ageDays: 20 })).toEqual({
			rows: [],
			story: null,
			tiles: []
		});
	});
});

describe('feeding over a week', () => {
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

	it('night and day as averages, the longest night gap and the gaps over the limit', () => {
		const { rows, story, tiles } = feedPeriod({ ...base(days(0, 5), at(4, 20)), limit });
		// the long gap of each night runs from 22:00 to 3:00
		expect(rows).toEqual([{ label: 'Nočná pauza', value: '22:00 – 03:00' }]);
		expect(story?.band).toEqual([
			{ label: 'najdlhší odstup v noci', value: '5 h 00 min' },
			{ label: 'v noci', value: '2×' },
			{ label: 'cez deň', value: '5×' }
		]);
		expect(story?.lines[0]).toBe('Najdlhší nočný odstup: 5 h 00 min (noc na po 16. 11.).');
		// each day 22→3 and 3→7:30 are over three hours; Monday has no 22:00 before it in the data
		expect(story?.lines.at(-1)).toMatch(/^Nad váš limit 3 h 00 min bolo \d+ z \d+ odstupov\.$/);
		expect(tile(tiles, 'Dojčenie za deň')?.value).toBe('Ø 1 h 10 min');
		expect(tile(tiles, 'Priem. kŕmenie')).toMatchObject({
			value: '10 min',
			sub: 'dĺžka jedného dojčenia'
		});
	});

	it('the week against the week before: time at the breast, one feed, the gaps', () => {
		// last week seven feeds a day of 8 min, this week of 10 min
		const short = (e: BabyEvent) => feed(e.start, 8);
		const before = days(-7, 0).map(short);
		// this week's first set begins with Sunday's 22:00 feed, which is last week's
		const now7 = days(0, 5).map((e) => (e.start < at(0, 0) ? short(e) : e));
		const { tiles } = feedPeriod({ ...base([...before, ...now7], at(4, 20)), limit });
		expect(tile(tiles, 'Dojčenie za deň')).toMatchObject({
			value: 'Ø 1 h 10 min',
			delta: '↑ 14 min oproti min. týždňu'
		});
		expect(tile(tiles, 'Priem. kŕmenie')).toMatchObject({
			value: '10 min',
			delta: '↑ 2 min oproti min. týždňu'
		});
		// the same rhythm; Friday evening's short gap to 22:00 has not happened yet
		expect(tile(tiles, 'Priem. odstup')?.delta).toBe('↑ 1 min oproti min. týždňu');
	});

	it('one feed in the period: a dash, not zero minutes', () => {
		const { story, tiles } = feedPeriod({ ...base([feed(at(0, 9))], at(0, 12)), limit });
		expect(story).toBe(null);
		expect(tile(tiles, 'Priem. odstup')?.value).toBe('—');
	});
});

describe('diapers over a week', () => {
	it('wet and dirty a day against the week before, over the logged days of each', () => {
		const day = (d: number, wet: number) => [
			diaper(at(d, 7), true, true),
			...Array.from({ length: wet - 1 }, (_, k) => diaper(at(d, 9 + 2 * k)))
		];
		const events = [
			...[-6, -5, -4].flatMap((d) => day(d, 5)),
			...[0, 1, 2].flatMap((d) => day(d, 7))
		];
		const { tiles } = diaperPeriod(base(events, at(3, 12)));
		expect(tile(tiles, 'Cikanie za deň')).toMatchObject({
			value: 'Ø 7',
			delta: '↑ 2 oproti min. týždňu'
		});
		expect(tiles.find((t) => t.label === 'Kakanie za deň')).toMatchObject({
			value: 'Ø 1',
			plain: true,
			delta: '→ rovnako oproti min. týždňu'
		});
	});

	it('counts only the days a diaper was logged, and names the days under the minimum', () => {
		const events = [
			// Monday and Tuesday: six wet each, one of them also dirty
			...[0, 1].flatMap((d) => [
				diaper(at(d, 7), true, true),
				...[10, 13, 16, 19, 22].map((h) => diaper(at(d, h)))
			]),
			// Wednesday: nothing logged. Thursday: four wet, a pale stool
			...[8, 12, 16, 20].map((h) => diaper(at(3, h))),
			diaper(at(3, 9, 10), false, true, 'pale')
		];
		const { story, tiles } = diaperPeriod(base(events, at(4, 12)));
		expect(story?.hint).toBe('z 3 zapísaných dní');
		expect(story?.band).toEqual([
			{ label: 'najdlhšie bez kakania', value: '2 dni 2 h' },
			{ label: 'dni s aspoň 6 mokrými', value: '2 z 3' },
			{ label: 'dni s kakaním', value: '3 z 3' }
		]);
		expect(story?.lines[0]).toBe('Menej ako 6 mokrých: št 19. 11. (4).');
		expect(story?.lines[1]).toBe('Bledá stolica včera 09:10.');
		expect(tile(tiles, 'Cikanie za deň')).toMatchObject({
			value: 'Ø 5,3',
			sub: 'spolu 16 za obdobie',
			// nothing logged the week before
			delta: undefined
		});
		expect(tile(tiles, 'Plienok za deň')).toMatchObject({
			value: 'Ø 5,7',
			sub: 'spolu 17 za obdobie'
		});
		expect(tile(tiles, 'Posledné kakanie')?.value).toBe('pred 27 h');
	});
});
