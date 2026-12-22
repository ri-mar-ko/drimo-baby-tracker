import { describe, expect, it } from 'vitest';
import {
	ago,
	diaperRows,
	diaperTiles,
	feedRows,
	feedStory,
	feedTiles,
	longSpan,
	sideFoot,
	nightStretchLine,
	sleepRows,
	sleepTiles,
	when
} from './dayDetail';
import { DAY, HOUR, MIN, addDays, atTime, startOfDay } from './format';
import { nightVsAverage } from './guidance/usual';
import { nightEnding, sleepDay } from './sleepNight';
import type { BabyEvent } from './types';

const today = startOfDay(Date.UTC(2026, 9, 29, 12));
const yesterday = addDays(today, -1);
/** A clock time on a day counted from `today`: at(-1, 21, 30) is yesterday 21:30. */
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

describe('night sleep and naps', () => {
	// Night set to 21:00, three naps and a bedtime at 20:40.
	const events = [
		sleep(at(0, 9), at(0, 10)),
		sleep(at(0, 13), at(0, 14, 30)),
		sleep(at(0, 17), at(0, 17, 30)),
		sleep(at(0, 20, 40), at(1, 2))
	];

	it('a bedtime shortly before the night hour is the night, not a fourth nap', () => {
		const d = sleepDay(events, today, at(1, 12));
		expect(d.naps).toBe(3);
		expect(d.napMs).toBe(3 * HOUR);
		expect(d.bedtime).toBe(at(0, 20, 40));
	});

	it('an evening catnap that ends before the night is a nap and not in the night', () => {
		const evening = [
			sleep(at(0, 18, 15), at(0, 19, 10)),
			sleep(at(0, 19, 40), at(0, 20, 5)),
			sleep(at(0, 20, 40), at(1, 2))
		];
		const night = nightEnding(evening, addDays(today, 1), at(1, 12));
		expect(night.fellAsleep).toBe(at(0, 20, 40));
		expect(night.wakeUps).toBe(0);
		expect(sleepDay(evening, today, at(1, 12)).naps).toBe(2);
	});

	it('one cycle before the night, woken for a feed, is a nap even when it crosses the night hour', () => {
		// down at 20:45, woken at 21:35, fed, then the night from 22:10
		const evening = [sleep(at(0, 20, 45), at(0, 21, 35)), sleep(at(0, 22, 10), at(1, 1, 30))];
		expect(sleepDay(evening, today, at(1, 12)).naps).toBe(1);
		const night = nightEnding(evening, addDays(today, 1), at(1, 12));
		expect(night.fellAsleep).toBe(at(0, 22, 10));
		expect(night.wakeUps).toBe(0);
		// with the night set to 22:00 the same holds for a nap from 21:15 to 22:05
		const later = [sleep(at(0, 21, 15), at(0, 22, 5)), sleep(at(0, 22, 40), at(1, 2))];
		expect(sleepDay(later, today, at(1, 12), 22, 7).naps).toBe(1);
		expect(nightEnding(later, addDays(today, 1), at(1, 12), 22, 7).fellAsleep).toBe(at(0, 22, 40));
	});

	it('says nothing against the baby’s average while the night is still going on', () => {
		const nights = [-4, -3, -2, -1].flatMap((d) => [sleep(at(d, 21), at(d + 1, 6))]);
		const tonight = [sleep(at(0, 21), at(1, 2))];
		// 02:15, awake for a feed: the night so far is not a short night
		expect(nightVsAverage([...nights, ...tonight], addDays(today, 1), at(1, 2, 15), 21, 7)).toBe(
			null
		);
		expect(
			nightVsAverage([...nights, sleep(at(0, 21), at(1, 6))], addDays(today, 1), at(1, 9), 21, 7)
				?.nights
		).toBe(4);
	});
});

describe('sleep day view', () => {
	it('the longest time awake counts the morning, from the end of the night', () => {
		const events = [
			sleep(at(-1, 20), at(0, 7)),
			sleep(at(0, 10), at(0, 11)),
			sleep(at(0, 13), at(0, 14))
		];
		const tiles = sleepTiles({ ...base(events, at(1, 12)), band: [14, 17] });
		expect(tile(tiles, 'Najdlhšie hore')).toMatchObject({
			value: '3 h 00 min',
			sub: '07:00 – 10:00'
		});
		// still up at 18:00 the same day: the stretch going on is the longest
		const live = sleepTiles({ ...base(events, at(0, 18)), band: [14, 17] });
		expect(tile(live, 'Najdlhšie hore')).toMatchObject({
			value: '4 h 00 min',
			sub: 'od 14:00, ešte hore'
		});
	});

	it('naps in one tile: how many, together, and usually once five days back it', () => {
		const week = [-5, -4, -3, -2, -1, 0].flatMap((d) => [
			sleep(at(d, 9), at(d, 9, 40)),
			sleep(at(d, 13), at(d, 13, 50)),
			sleep(at(d, 21), at(d + 1, 6))
		]);
		const tiles = sleepTiles({ ...base(week, at(0, 18)), band: [14, 17] });
		expect(tile(tiles, 'Zdriemnutia')).toMatchObject({
			value: '2×',
			sub: 'spolu 1 h 30 min · zvyčajne 45 min',
			// the same two naps by 18:00 yesterday
			delta: '→ rovnako oproti včera o tomto čase'
		});
		// at 13:20 today's second nap has run 20 min; yesterday's is cut at 13:20 too
		const running = [...week.filter((e) => e.start !== at(0, 13)), sleep(at(0, 13), null)];
		const midNap = sleepTiles({ ...base(running, at(0, 13, 20)), band: [14, 17] });
		expect(tile(midNap, 'Zdriemnutia')?.delta).toBe('→ rovnako oproti včera o tomto čase');
		// a single day says nothing about "usually"
		const one = sleepTiles({
			...base([sleep(at(0, 9), at(0, 9, 40))], at(0, 18)),
			band: [14, 17]
		});
		expect(tile(one, 'Zdriemnutia')?.sub).toBe('spolu 40 min');
	});

	it('rows: up since, the last sleep, and how long the baby is usually up before a nap', () => {
		const week = [-5, -4, -3, -2, -1, 0].flatMap((d) => [
			sleep(at(d - 1, 21), at(d, 7)),
			sleep(at(d, 8, 10), at(d, 9)),
			sleep(at(d, 10, 30), at(d, 11))
		]);
		const rows = sleepRows(base(week, at(0, 12)), {
			asleepSince: null,
			last: { start: at(0, 10, 30), end: at(0, 11) }
		});
		expect(rows).toEqual([
			{ label: 'Hore od', value: '11:00', rest: '1 h 00 min' },
			{ label: 'Posledný spánok', value: '30 min' },
			// awake 1 h 10 min before the first nap and 1 h 30 min before the second
			{ label: 'Zvyčajne býva hore', value: '1 h 10 – 1 h 30 min' }
		]);
		expect(sleepRows(base(week, at(0, 12)), { asleepSince: at(0, 11, 40), last: null })).toEqual([
			{ label: 'Spí od', value: '11:40', rest: '20 min' }
		]);
	});

	it('the longest stretch of the last nights, with the best one named', () => {
		const nights = [-2, -1, 0].flatMap((d, k) => [
			sleep(at(d - 1, 21), at(d, 0)),
			sleep(at(d, 0, 30), at(d, 4 + k))
		]);
		expect(nightStretchLine(base(nights, at(0, 12)))).toBe(
			'Najdlhší úsek za posledných 3 nocí priemerne 4 h 30 min, najviac 5 h 30 min (túto noc).'
		);
		expect(nightStretchLine(base(nights.slice(0, 2), at(0, 12)))).toBe(null);
	});
});

describe('feeding day view', () => {
	// The audit's example: a five-hour gap over midnight.
	const events = [
		feed(at(-1, 21, 30)),
		feed(at(0, 2, 30)),
		feed(at(0, 5, 30)),
		feed(at(0, 8)),
		feed(at(0, 10, 30))
	];
	const limit = { maxFeedGapMin: 150, weightRegained: true, feedLimit: 'all' as const };

	it('the gap over midnight is in the average and is the longest', () => {
		const tiles = feedTiles(base(events, at(0, 12)));
		expect(tile(tiles, 'Priem. odstup')).toMatchObject({
			value: '3 h 15 min',
			sub: 'najdlhší 5 h 00 min od 21:30'
		});
	});

	it('one feed has no gap: a dash and no change', () => {
		const tiles = feedTiles(
			base([feed(at(-1, 9)), feed(at(-1, 11, 30)), feed(at(0, 9))], at(0, 12))
		);
		// the gap from yesterday 11:30 to today 9:00 is today's only one
		expect(tile(tiles, 'Priem. odstup')?.value).toBe('21 h 30 min');
		const alone = feedTiles(base([feed(at(0, 9))], at(0, 12)));
		expect(tile(alone, 'Priem. odstup')).toMatchObject({ value: '—', delta: undefined });
	});

	it('the night as a whole against the day, and the gaps over the limit', () => {
		const story = feedStory({ ...base(events, at(0, 12)), limit, feedBand: [8, 12] })!;
		expect(story.band).toEqual([
			{ label: 'najdlhší odstup v noci', value: '5 h 00 min' },
			{ label: 'v noci', value: '3×' },
			{ label: 'cez deň', value: '2×' }
		]);
		expect(story.lines[0]).toBe(
			'Nad váš limit 2 h 30 min boli dnes 2 odstupy, najdlhší 5 h 00 min (21:30 – 02:30).'
		);
		expect(story.note).toBe(
			'Za posledných 24 h: 5 kŕmení. V tomto veku býva bežných 8–12, každé dieťa je iné.'
		);
	});

	it('no limit, no sentence about it; within the limit says so', () => {
		const off = feedStory({
			...base(events, at(0, 12)),
			limit: { ...limit, feedLimit: 'off' },
			feedBand: null
		})!;
		expect(off.lines).toEqual([]);
		const calm = feedStory({
			...base([feed(at(0, 8)), feed(at(0, 10))], at(0, 12)),
			limit,
			feedBand: null
		})!;
		expect(calm.lines[0]).toBe('Všetky odstupy dnes boli do vášho limitu 2 h 30 min.');
	});

	it('a top-up is one feed with the feed before it, also in the average length', () => {
		const withTopUp = [feed(at(0, 8), 20), feed(at(0, 8, 30), 5), feed(at(0, 11), 25)];
		const tiles = feedTiles(base(withTopUp, at(0, 12)));
		expect(tile(tiles, 'Dojčenie spolu')?.value).toBe('50 min');
		expect(tile(tiles, 'Priem. kŕmenie')).toMatchObject({
			value: '25 min',
			sub: 'dĺžka jedného dojčenia'
		});
	});

	it('how much the baby fed against yesterday by this hour, not against the whole yesterday', () => {
		// yesterday 20 min before noon and 30 min after; today 35 min by noon
		const feeds = [
			feed(at(-1, 8), 10),
			feed(at(-1, 11), 10),
			feed(at(-1, 15), 15),
			feed(at(-1, 19), 15),
			feed(at(0, 8), 20),
			feed(at(0, 11), 15)
		];
		const tiles = feedTiles(base(feeds, at(0, 12)));
		expect(tile(tiles, 'Dojčenie spolu')).toMatchObject({
			value: '35 min',
			delta: '↑ 15 min oproti včera o tomto čase'
		});
		// the average length is held against the whole day before: 17,5 min against 12,5 min
		expect(tile(tiles, 'Priem. kŕmenie')).toMatchObject({
			value: '17 min',
			delta: '↑ 5 min oproti včera'
		});
		// a feed still running yesterday at this hour is cut at the hour
		const running = [feed(at(-1, 11, 50), 30), feed(at(0, 11, 50), 10)];
		expect(tile(feedTiles(base(running, at(0, 12))), 'Dojčenie spolu')?.delta).toBe(
			'→ rovnako oproti včera o tomto čase'
		);
		// an earlier day is held against the whole day before it
		expect(tile(feedTiles(base(feeds, at(1, 12))), 'Dojčenie spolu')).toMatchObject({
			value: '35 min',
			delta: '↓ 15 min oproti predošlému dňu'
		});
		// nothing the day before, nothing to compare with
		expect(tile(feedTiles(base([feed(at(0, 8), 20)], at(0, 12))), 'Dojčenie spolu')?.delta).toBe(
			undefined
		);
	});

	it('rows: the last feed, the side that is next, the deadline or that it has passed', () => {
		const now = at(0, 12);
		expect(
			feedRows(base(events, now), {
				last: at(0, 10, 30),
				runningSince: null,
				nextSide: 'R',
				latest: at(0, 13)
			})
		).toEqual([
			{ label: 'Posledné kŕmenie', value: '10:30', rest: 'pred 1 h 30 min' },
			// how long the last feed took, and on which side
			{ label: 'Trvalo', value: '10 min', rest: 'ľavý' },
			{ label: 'Na rade', value: 'Pravý prs' },
			{ label: 'Kŕmiť najneskôr', value: '13:00', rest: 'o 1 h 00 min' }
		]);
		expect(
			feedRows(base(events, now), {
				last: at(0, 8),
				runningSince: null,
				nextSide: null,
				latest: at(0, 10, 30)
			}).at(-1)
		).toEqual({ label: 'Už je čas kŕmiť', value: '10:30', rest: 'limit bol' });
	});
});

describe('feeding: the baby’s usual, the last feed, the sides', () => {
	it('time at the breast against the baby’s own usual by this hour, from three days on', () => {
		// 20 min by noon on each of the four days before, 30 min today
		const feeds = [
			...[-4, -3, -2, -1].flatMap((d) => [
				feed(at(d, 8), 10),
				feed(at(d, 11), 10),
				feed(at(d, 16), 15)
			]),
			feed(at(0, 8), 15),
			feed(at(0, 11), 15)
		];
		expect(tile(feedTiles(base(feeds, at(0, 12))), 'Dojčenie spolu')).toMatchObject({
			value: '30 min',
			sub: 'o tomto čase zvyčajne 20 min',
			delta: '↑ 10 min oproti včera o tomto čase'
		});
		// two days are not a "usually"
		const few = feeds.filter((e) => e.start >= at(-2, 0));
		expect(tile(feedTiles(base(few, at(0, 12))), 'Dojčenie spolu')?.sub).toBe(undefined);
		// an earlier day is held against whole days
		expect(tile(feedTiles(base(feeds, at(1, 12))), 'Dojčenie spolu')?.sub).toBe(
			'zvyčajne 35 min za deň'
		);
	});

	it('the last feed with both sides, a top-up counted in', () => {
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
		const rows = feedRows(base([both, feed(at(0, 10, 25), 4, 'R')], at(0, 12)), {
			last: at(0, 10),
			runningSince: null,
			nextSide: null,
			latest: null
		});
		expect(rows[1]).toEqual({ label: 'Trvalo', value: '22 min', rest: 'Ľ 10 · P 12 min' });
	});

	it('the foot of Left / right says which side got more', () => {
		expect(sideFoot(31 * MIN, 22 * MIN)).toEqual({
			icon: 'left',
			amount: 'Ľavý +9 min',
			against: 'viac ako pravý'
		});
		expect(sideFoot(20 * MIN, 45 * MIN).amount).toBe('Pravý +25 min');
		expect(sideFoot(20 * MIN, 20 * MIN).icon).toBe('even');
	});
});

describe('diaper day view', () => {
	it('says when and how long ago in days, not in hours', () => {
		const now = at(0, 10);
		expect(ago(now - 13 * MIN, now)).toBe('pred 13 min');
		expect(ago(now - 22 * HOUR, now)).toBe('pred 22 h');
		expect(ago(now - 73 * HOUR, now)).toBe('pred 3 dňami');
		expect(when(at(0, 9), now)).toBe('09:00');
		expect(when(at(-1, 21, 10), now)).toBe('včera 21:10');
		expect(longSpan(28 * HOUR)).toBe('1 deň 4 h');
		expect(longSpan(3 * DAY)).toBe('3 dni');
	});

	it('rows: the last wet and the last dirty one', () => {
		const events = [diaper(at(-1, 21, 10), false, true), diaper(at(0, 8, 30))];
		expect(diaperRows(base(events, at(0, 10)))).toEqual([
			{ label: 'Posledné cikanie', value: '08:30', rest: 'pred 1 h 30 min' },
			{ label: 'Posledné kakanie', value: 'včera 21:10', rest: 'pred 13 h' }
		]);
	});

	const opts = { sex: 'm' as const, minWet: 6, dirtyMatters: false };

	it('wet and dirty since midnight against yesterday by this hour', () => {
		const events = [
			// yesterday: two wet by noon (one of them also dirty), two after
			diaper(at(-1, 9)),
			diaper(at(-1, 11), true, true),
			diaper(at(-1, 15)),
			diaper(at(-1, 20)),
			// today by noon: three wet
			diaper(at(0, 7)),
			diaper(at(0, 9)),
			diaper(at(0, 11))
		];
		const tiles = diaperTiles({ ...base(events, at(0, 12)), ...opts });
		expect(tile(tiles, 'Cikanie')).toMatchObject({
			value: '3',
			delta: '↑ 1 oproti včera o tomto čase'
		});
		// past six weeks more or fewer poos is neither better nor worse: a grey arrow
		expect(tiles.find((t) => t.label === 'Kakanie')).toMatchObject({
			value: '0',
			sub: '1× za posledných 7 dní',
			plain: true,
			delta: '↓ 1 oproti včera o tomto čase'
		});
		// the rolling day against the minimum: yesterday 15:00 and 20:00, and today's three
		expect(tile(tiles, 'Mokré za 24 h')).toMatchObject({ value: '5', sub: 'v tomto veku aspoň 6' });
	});

	it('compares in the morning too: none by this hour yesterday is a real zero', () => {
		const events = [diaper(at(-1, 9)), diaper(at(-1, 15)), diaper(at(0, 5)), diaper(at(0, 6, 30))];
		const tiles = diaperTiles({ ...base(events, at(0, 7)), ...opts });
		expect(tile(tiles, 'Cikanie')?.delta).toBe('↑ 2 oproti včera o tomto čase');
		// nothing logged the day before: nothing to compare with
		const first = diaperTiles({ ...base([diaper(at(0, 6))], at(0, 7)), ...opts });
		expect(tile(first, 'Cikanie')?.delta).toBe(undefined);
	});

	it('the baby’s usual by this hour from three logged days; an earlier day against the day before', () => {
		const events = [
			...[-3, -2, -1].flatMap((d) => [diaper(at(d, 8)), diaper(at(d, 11)), diaper(at(d, 17))]),
			diaper(at(0, 8))
		];
		const tiles = diaperTiles({ ...base(events, at(0, 12)), ...opts });
		expect(tile(tiles, 'Cikanie')).toMatchObject({
			value: '1',
			sub: 'o tomto čase zvyčajne 2',
			delta: '↓ 1 oproti včera o tomto čase'
		});
		const past = diaperTiles({ ...base(events, at(0, 12), yesterday), ...opts });
		expect(tile(past, 'Cikanie')).toMatchObject({
			value: '3',
			sub: 'v tomto veku aspoň 6 za deň',
			delta: '→ rovnako oproti predošlému dňu'
		});
		// the rolling 24 hours belong to today only
		expect(tile(past, 'Mokré za 24 h')).toBe(undefined);
	});

	it('the baby’s own longest pause between poos, the one going on included', () => {
		const events = [
			diaper(at(-5, 9), false, true),
			diaper(at(-4, 13), false, true),
			diaper(at(-2, 9), false, true)
		];
		expect(
			tile(diaperTiles({ ...base(events, at(0, 13)), ...opts }), 'Najdlhšie bez kakania')
		).toEqual({
			label: 'Najdlhšie bez kakania',
			value: '2 dni 4 h',
			sub: 'jeho najdlhšia pauza za 14 dní'
		});
		// for a girl, "jej"
		expect(
			tile(diaperTiles({ ...base(events, at(0, 13)), ...opts, sex: 'f' }), 'Najdlhšie bez kakania')
				?.sub
		).toBe('jej najdlhšia pauza za 14 dní');
		expect(
			tile(
				diaperTiles({ ...base(events.slice(0, 2), at(0, 13)), ...opts }),
				'Najdlhšie bez kakania'
			)
		).toBe(undefined);
	});
});
