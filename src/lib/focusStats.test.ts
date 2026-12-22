import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN, addDays, atTime, duration, startOfDay } from './format';
import { eventDetail } from './eventText';
import { focusStats } from './focusStats';
import { periodRange, shiftPeriod } from './periods';
import { buildReport } from './report';
import type { BabyEvent } from './types';

const today = startOfDay(Date.UTC(2026, 9, 29, 12));
let n = 0;
const diaper = (at: number): BabyEvent => ({
	id: `d${n++}`,
	type: 'diaper',
	start: at,
	end: at,
	data: { wet: true, dirty: false },
	createdBy: 'u',
	createdAt: at,
	updatedAt: at
});

describe('focusStats comparisons', () => {
	it('compares a running day with yesterday up to the same time of day', () => {
		const now = today + 12 * HOUR;
		const events = [
			// today until noon: 4 diapers
			...[2, 5, 8, 11].map((h) => diaper(today + h * HOUR)),
			// yesterday: 3 before noon, 5 after (8 in total)
			...[3, 6, 9, 13, 15, 17, 20, 23].map((h) => diaper(today - DAY + h * HOUR))
		];
		const s = focusStats({
			type: 'diaper',
			period: 'day',
			events,
			days: [today],
			prevDays: [today - DAY],
			refDays: Array.from({ length: 7 }, (_, k) => today - (7 - k) * DAY),
			now,
			ageDays: 20,
			nightStartHour: 21,
			nightEndHour: 7
		});
		// 4 today vs 3 yesterday by noon, not vs 8 for the whole of yesterday
		// wet and dirty each get a chip: the hero shows both numbers
		expect(s.comparisons[0]).toBe('mokré ↑ 1 oproti včerajšku do tejto hodiny');
		expect(s.tiles.find((t) => t.label === 'Cikanie')?.delta).toBe('↑ 1 oproti včera');
	});
});

describe('focusStats feed', () => {
	const at = (h: number) => today + h * HOUR;
	const feed = (h: number, data: Extract<BabyEvent, { type: 'feed' }>['data']): BabyEvent => ({
		id: `f${n++}`,
		type: 'feed',
		start: at(h),
		end: at(h),
		data,
		createdBy: 'u',
		createdAt: at(h),
		updatedAt: at(h)
	});

	it('leaves pumping out of the feeds and the gaps, with its own tile', () => {
		const events = [
			feed(2, { kind: 'bottle', ml: 90, milk: 'formula' }),
			feed(3, { kind: 'pump', ml: 70 }),
			feed(5, { kind: 'bottle', ml: 100, milk: 'formula' })
		];
		const s = focusStats({
			type: 'feed',
			period: 'day',
			events,
			days: [today],
			prevDays: [today - DAY],
			refDays: [],
			now: at(12),
			ageDays: 20,
			nightStartHour: 21,
			nightEndHour: 7
		});
		expect(s.hero).toBe('2×');
		expect(s.tiles.find((t) => t.label === 'Priem. odstup')?.value).toBe('3 h 00 min');
		expect(s.tiles.find((t) => t.label === 'Fľaša')?.value).toBe('190 ml');
		expect(s.tiles.find((t) => t.label === 'Odsávanie')?.value).toBe('70 ml');
	});
});

// A plain November week (no clock change): Monday 16 to Sunday 22 November 2026.
const mon = new Date(2026, 10, 16).getTime();
const wd = (k: number) => addDays(mon, k);
const hm = (k: number, h: number, m = 0) => atTime(wd(k), h, m);
let m = 0;
const mk = (e: Partial<BabyEvent> & Pick<BabyEvent, 'type' | 'start' | 'end'>): BabyEvent =>
	({ id: `w${m++}`, data: {}, createdBy: 'u', createdAt: 0, updatedAt: 0, ...e }) as BabyEvent;
const breastFeed = (start: number, mins: number) =>
	mk({
		type: 'feed',
		start,
		end: start + mins * MIN,
		data: { kind: 'breast', segments: [{ side: 'L', start, end: start + mins * MIN }] }
	});
const wetDiaper = (start: number) =>
	mk({ type: 'diaper', start, end: start, data: { wet: true, dirty: false } });
const sleepFrom = (start: number, end: number | null) => mk({ type: 'sleep', start, end });
const tummyAt = (start: number, mins: number, data: Record<string, number> = {}) =>
	mk({ type: 'tummy', start, end: start + mins * MIN, data });

function week(
	type: 'sleep' | 'feed' | 'diaper' | 'tummy',
	events: BabyEvent[],
	now: number,
	extra: { ageDays?: number; anchor?: number; mobile?: boolean } = {}
) {
	const anchor = extra.anchor ?? mon;
	const r = periodRange('week', anchor);
	const prev = periodRange('week', shiftPeriod('week', anchor, -1));
	return focusStats({
		type,
		period: 'week',
		events,
		days: r.days,
		prevDays: prev.days,
		refDays: Array.from({ length: 28 }, (_, k) => addDays(r.from, k - 28)),
		now,
		ageDays: extra.ageDays ?? 60,
		nightStartHour: 21,
		nightEndHour: 7,
		mobile: extra.mobile
	});
}
const tile = (s: ReturnType<typeof focusStats>, label: string) =>
	s.tiles.find((t) => t.label === label);

describe('focusStats week tiles per day', () => {
	// Wednesday noon: Monday and Tuesday are complete, Wednesday is half done.
	const now = hm(2, 12);
	const events: BabyEvent[] = [];
	for (const k of [0, 1]) {
		for (let h = 0; h < 24; h += 3)
			events.push(breastFeed(hm(k, h, 30), 10), wetDiaper(hm(k, h, 45)));
		for (const h of [1, 9, 13, 17]) events.push(sleepFrom(hm(k, h), hm(k, h, 50)));
		for (const h of [10, 14, 18]) events.push(tummyAt(hm(k, h), 5));
	}
	for (const h of [0, 3, 6, 9]) events.push(breastFeed(hm(2, h, 30), 10), wetDiaper(hm(2, h, 45)));
	for (const h of [1, 9]) events.push(sleepFrom(hm(2, h), hm(2, h, 50)));
	events.push(sleepFrom(hm(2, 11), null));
	events.push(tummyAt(hm(2, 10), 5), tummyAt(hm(2, 11), 5));

	it('divides by the same days it sums, as the hero and the report do', () => {
		const feed = week('feed', events, now);
		expect(feed.hero).toBe('Ø 8×');
		expect(tile(feed, 'Dojčenie za deň')?.value).toBe('1 h 20 min');
		const report = buildReport({
			events,
			baby: {
				name: 'B',
				birthDate: '2026-09-17',
				feedingType: 'breast',
				weightRegained: true,
				maxFeedGapMin: 180,
				enabledTypes: [],
				nightStartHour: 21,
				nightEndHour: 7
			},
			now,
			length: 7
		});
		expect(tile(feed, 'Dojčenie za deň')?.value).toBe(duration(report.feed.breastMsPerDay!.avg));
		expect(tile(week('diaper', events, now), 'Plienok spolu')?.sub).toBe('Ø 8 za deň');
		expect(tile(week('sleep', events, now), 'Počet spánkov')?.value).toBe('4');
		expect(tile(week('tummy', events, now), 'Počet chvíľok')?.value).toBe('3');
	});
});

describe('focusStats age in the period', () => {
	// Born on Monday: the week is days 1-7 of life, each with its own minimum.
	const now = hm(7, 12);
	const events: BabyEvent[] = [];
	for (let k = 0; k < 7; k++) {
		const wet = Math.min(6, k + 1);
		for (let j = 0; j < wet; j++) events.push(wetDiaper(hm(k, 2 + j * 3)));
		// 5 min on the tummy a day: enough while the target is 3 min (to day 14)
		events.push(tummyAt(hm(k, 10), 5));
	}

	it('holds each day of a newborn week against that day’s diaper minimum', () => {
		const s = week('diaper', events, now, { ageDays: 6 });
		expect(tile(s, 'Dni pod minimom')?.value).toBe('0 z 7');
	});

	it('holds each day against the tummy target for the age on that day', () => {
		// days 10-16 of age: 3 min until day 14, then 10 min
		const s = week('tummy', events, now, { ageDays: 16 });
		expect(tile(s, 'Dni so splneným cieľom')?.value).toBe('5 z 7');
	});

	it('shows no minimum after the first year', () => {
		const s = week('diaper', events, now, { ageDays: 400 });
		expect(tile(s, 'Dni pod minimom')).toBeUndefined();
		expect(tile(s, 'Cikanie')?.sub).toBe('');
	});

	it('shows no tummy target once the baby is mobile', () => {
		const s = week('tummy', events, now, { ageDays: 200, mobile: true });
		expect(tile(s, 'Cieľ pre vek')).toBeUndefined();
		expect(tile(s, 'Dni so splneným cieľom')).toBeUndefined();
		expect(s.heroSub).toBe('za deň');
	});
});

describe('focusStats week with no complete day yet', () => {
	it('shows Monday morning as today so far, without comparisons', () => {
		const events = [
			// last week: 14 h a day
			...Array.from({ length: 7 }, (_, k) => sleepFrom(hm(k - 7, 8), hm(k - 7, 22))),
			sleepFrom(hm(0, 5), hm(0, 7))
		];
		const s = week('sleep', events, hm(0, 7));
		expect(s.hero).toBe('2 h 00 min');
		expect(s.heroSub).toBe('spánku dnes zatiaľ');
		expect(s.comparisons).toEqual([]);
		expect(s.tiles.every((t) => !t.delta)).toBe(true);
	});
});

describe('focusStats week with only tummy time logged', () => {
	it('averages the days that have tummy time, not a zero for today', () => {
		// Monday to Thursday 10 min each and nothing else logged; now is Friday noon
		const events = Array.from({ length: 4 }, (_, k) => tummyAt(hm(k, 10), 10));
		const s = week('tummy', events, hm(4, 12));
		expect(s.hero).toBe('Ø 10 min');
	});
});

describe('focusStats longest gaps', () => {
	it('skips a gap across a whole day without entries', () => {
		// a complete week, Tuesday not logged at all
		const events: BabyEvent[] = [];
		for (const k of [0, 2, 3, 4, 5, 6])
			for (let h = 0; h < 24; h += 3) {
				events.push(breastFeed(hm(k, h), 10));
				events.push(sleepFrom(hm(k, h, 30), hm(k, h + 2)));
			}
		const now = hm(7, 12);
		expect(tile(week('feed', events, now), 'Najdlhší odstup')?.value).toBe('3 h 00 min');
		expect(tile(week('sleep', events, now), 'Najdlhšie hore')?.value).toBe('1 h 30 min');
	});
});

describe('focusStats tummy and breast detail', () => {
	it('leaves the pauses out of the tummy sessions', () => {
		const events = [tummyAt(hm(0, 10), 20, { pausedMs: 15 * MIN }), wetDiaper(hm(0, 9))];
		const s = focusStats({
			type: 'tummy',
			period: 'day',
			events,
			days: [wd(0)],
			prevDays: [wd(-1)],
			refDays: [],
			now: hm(0, 12),
			ageDays: 60,
			nightStartHour: 21,
			nightEndHour: 7
		});
		expect(s.hero).toBe('5 min');
		expect(tile(s, 'Priem. chvíľka')?.value).toBe('5 min');
		expect(tile(s, 'Najdlhšia chvíľka')?.value).toBe('5 min');
	});

	const day = (events: BabyEvent[]) =>
		focusStats({
			type: 'feed',
			period: 'day',
			events,
			days: [wd(0)],
			prevDays: [wd(-1)],
			refDays: [],
			now: hm(0, 23),
			ageDays: 60,
			nightStartHour: 21,
			nightEndHour: 7
		});

	it('reads one feed’s sides as its journal row does', () => {
		const at = (mm: number, ss: number) => new Date(2026, 10, 16, 10, mm, ss).getTime();
		const e = mk({
			type: 'feed',
			start: at(0, 40),
			end: at(9, 10),
			data: {
				kind: 'breast',
				segments: [
					{ side: 'L', start: at(0, 40), end: at(5, 20) },
					{ side: 'R', start: at(5, 20), end: at(9, 10) }
				]
			}
		});
		const s = day([e]);
		expect(tile(s, 'Ľavý / pravý')?.sub).toBe('Ľ 5 min · P 4 min');
		expect(eventDetail(e, hm(0, 23))).toBe('Ľ 5 min · P 4 min');
		expect(tile(s, 'Dojčenie spolu')?.value).toBe('9 min');
	});

	it('splits left and right into shares that make 100 %', () => {
		const start = hm(0, 10);
		const e = mk({
			type: 'feed',
			start,
			end: start + 8 * MIN,
			data: {
				kind: 'breast',
				segments: [
					{ side: 'L', start, end: start + MIN },
					{ side: 'R', start: start + MIN, end: start + 8 * MIN }
				]
			}
		});
		expect(tile(day([e]), 'Ľavý / pravý')?.value).toBe('13 / 87 %');
	});
});

describe('focusStats on the 25-hour day', () => {
	it('still compares with yesterday up to this hour after 24 h have passed', () => {
		// 25 October 2026, clocks went back at 03:00; at 23:30 25.5 h have passed
		const day = new Date(2026, 9, 25).getTime();
		const yesterday = new Date(2026, 9, 24).getTime();
		const events = [
			...[2, 8, 14, 20].map((h) => wetDiaper(atTime(day, h, 0))),
			...[3, 9, 15, 23].map((h) => wetDiaper(atTime(yesterday, h, 45)))
		];
		const s = focusStats({
			type: 'diaper',
			period: 'day',
			events,
			days: [day],
			prevDays: [yesterday],
			refDays: [],
			now: atTime(day, 23, 30),
			ageDays: 60,
			nightStartHour: 21,
			nightEndHour: 7
		});
		// yesterday by 23:30: 3 diapers (the 23:45 one comes later)
		// wet and dirty each get a chip: the hero shows both numbers
		expect(s.comparisons[0]).toBe('mokré ↑ 1 oproti včerajšku do tejto hodiny');
	});
});
