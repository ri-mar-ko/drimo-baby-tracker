import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN, startOfDay } from './format';
import { nightEnding, regularity } from './sleepNight';
import { daySummary, segmentMin, tummyMs } from './stats';
import type { BabyEvent } from './types';

const day = startOfDay(Date.UTC(2026, 9, 28, 12));
let n = 0;
const ev = (e: Partial<BabyEvent> & Pick<BabyEvent, 'type' | 'start' | 'end'>): BabyEvent =>
	({ id: `e${n++}`, data: {}, createdBy: 'u', createdAt: 0, updatedAt: 0, ...e }) as BabyEvent;
const sleep = (from: number, to: number | null) => ev({ type: 'sleep', start: from, end: to });

describe('daySummary', () => {
	it('clips a sleep that crosses midnight to the day and splits night/day', () => {
		const events = [sleep(day - HOUR, day + 2 * HOUR), sleep(day + 13 * HOUR, day + 14 * HOUR)];
		const s = daySummary(events, day, day + DAY, 21, 7);
		expect(s.sleepMs).toBe(3 * HOUR);
		expect(s.nightSleepMs).toBe(2 * HOUR);
		expect(s.daySleepMs).toBe(HOUR);
		expect(s.longestSleepMs).toBe(HOUR); // only sleeps that *start* that day count
	});

	it('counts feeds, breast time, gaps and diapers', () => {
		const feed = (h: number, mins: number) =>
			ev({
				type: 'feed',
				start: day + h * HOUR,
				end: day + h * HOUR + mins * MIN,
				data: {
					kind: 'breast',
					segments: [{ side: 'L', start: day + h * HOUR, end: day + h * HOUR + mins * MIN }]
				}
			});
		const diaper = (h: number, wet: boolean, dirty: boolean) =>
			ev({ type: 'diaper', start: day + h * HOUR, end: day + h * HOUR, data: { wet, dirty } });
		const s = daySummary(
			[feed(2, 10), feed(5, 20), feed(8, 15), diaper(3, true, true), diaper(6, true, false)],
			day,
			day + DAY
		);
		expect(s.feeds).toBe(3);
		expect(s.breastMs).toBe(45 * MIN);
		expect(s.avgFeedGapMs).toBe(3 * HOUR);
		expect(s.wet).toBe(2);
		expect(s.dirty).toBe(1);
	});

	it('sums pumping apart: it is not a feed and does not change the gaps', () => {
		const bottle = (h: number, ml: number) =>
			ev({
				type: 'feed',
				start: day + h * HOUR,
				end: day + h * HOUR,
				data: { kind: 'bottle', ml, milk: 'formula' }
			});
		const pump = (h: number, ml: number) =>
			ev({
				type: 'feed',
				start: day + h * HOUR,
				end: day + h * HOUR,
				data: { kind: 'pump', ml, side: 'L' }
			});
		const s = daySummary([bottle(2, 90), pump(4, 60), bottle(5, 100), pump(9, 40)], day, day + DAY);
		expect(s.feeds).toBe(2);
		expect(s.bottleMl).toBe(190);
		expect(s.pumpMl).toBe(100);
		expect(s.avgFeedGapMs).toBe(3 * HOUR);
	});

	it('ignores deleted entries and counts a running sleep up to now', () => {
		const deleted = { ...sleep(day + HOUR, day + 2 * HOUR), deleted: true };
		const s = daySummary([deleted, sleep(day + 10 * HOUR, null)], day, day + 11 * HOUR);
		expect(s.sleepMs).toBe(HOUR);
	});
});

describe('nightEnding', () => {
	it('collects sleeps from 19:00 the evening before until 07:00', () => {
		const events = [
			sleep(day - 3 * HOUR, day - HOUR), // 21:00–23:00
			sleep(day + HOUR, day + 4 * HOUR), // 01:00–04:00
			sleep(day + 5 * HOUR, day + 7 * HOUR), // 05:00–07:00
			sleep(day + 9 * HOUR, day + 10 * HOUR) // morning nap, not part of the night
		];
		const night = nightEnding(events, day, day + 12 * HOUR);
		expect(night.sessions).toHaveLength(3);
		expect(night.totalMs).toBe(7 * HOUR);
		expect(night.longestMs).toBe(3 * HOUR);
		expect(night.fellAsleep).toBe(day - 3 * HOUR);
		expect(night.wokeUp).toBe(day + 7 * HOUR);
		expect(night.wakeUps).toBe(2);
	});
});

describe('regularity', () => {
	it('finds bedtime and morning wake as minutes after 18:00', () => {
		const events = [
			sleep(day + 19 * HOUR, day + 19 * HOUR + 30 * MIN), // too short to count as bedtime
			sleep(day + 20 * HOUR, day + 23 * HOUR), // bedtime 20:00
			sleep(day + DAY + HOUR, day + DAY + 6 * HOUR) // ends 06:00
		];
		const [r] = regularity(events, [day], day + 2 * DAY);
		expect(r.bedtime).toBe(120);
		expect(r.morning).toBe(12 * 60);
	});
});

describe('clock-change days', () => {
	// 2026-10-25 has 25 hours in Slovakia (clocks go back at 03:00).
	const longDay = new Date(2026, 9, 25).getTime();

	it('counts a feed at 23:30 on the 25-hour day', () => {
		const at = new Date(2026, 9, 25, 23, 30).getTime();
		const feed = ev({
			type: 'feed',
			start: at,
			end: at + 10 * MIN,
			data: { kind: 'breast', segments: [{ side: 'L', start: at, end: at + 10 * MIN }] }
		});
		expect(daySummary([feed], longDay, longDay + 2 * DAY).feeds).toBe(1);
	});

	it('runs the test suite in Slovak time', () => {
		expect(new Date(2026, 9, 26).getTime() - longDay).toBe(25 * HOUR);
	});
});

describe('tummy time pauses', () => {
	const noon = day + 12 * HOUR;
	const tummy = (end: number | null, data: { pausedAt?: number; pausedMs?: number }) =>
		ev({ type: 'tummy', start: noon, end, data }) as Extract<BabyEvent, { type: 'tummy' }>;

	it('counts a finished session without its pauses', () => {
		const e = tummy(noon + 10 * MIN, { pausedMs: 3 * MIN });
		expect(tummyMs(e, noon + HOUR)).toBe(7 * MIN);
		expect(daySummary([e], day, noon + HOUR).tummyMs).toBe(7 * MIN);
	});

	it('keeps counting a running session', () => {
		const e = tummy(null, { pausedMs: 2 * MIN });
		expect(tummyMs(e, noon + 5 * MIN)).toBe(3 * MIN);
		expect(daySummary([e], day, noon + 5 * MIN).tummyMs).toBe(3 * MIN);
	});

	it('stands still while paused', () => {
		const e = tummy(null, { pausedAt: noon + 4 * MIN, pausedMs: MIN });
		for (const now of [noon + 5 * MIN, noon + 30 * MIN]) {
			expect(tummyMs(e, now)).toBe(3 * MIN);
			expect(daySummary([e], day, now).tummyMs).toBe(3 * MIN);
		}
	});

	it('never goes below zero', () => {
		expect(tummyMs(tummy(noon + MIN, { pausedMs: 5 * MIN }), noon + HOUR)).toBe(0);
	});
});

describe('segmentMin', () => {
	it('adds up per side to the total, in clock minutes', () => {
		const at = (m: number, s: number) => new Date(2026, 10, 7, 10, m, s).getTime();
		const segs = [
			{ side: 'L' as const, start: at(0, 50), end: at(8, 30) },
			{ side: 'R' as const, start: at(9, 10), end: at(16, 40) }
		];
		expect(segmentMin(segs, 'L', at(30, 0))).toBe(8);
		expect(segmentMin(segs, 'R', at(30, 0))).toBe(7);
		expect(segmentMin(segs, null, at(30, 0))).toBe(15);
	});
});

describe('daySummary on clock-change days', () => {
	// The night starts at 21:00 by the clock: a 20:30–21:30 sleep is half night.
	const halfNight = (y: number, m: number, d: number) => {
		const day = new Date(y, m, d).getTime();
		const s = daySummary(
			[sleep(new Date(y, m, d, 20, 30).getTime(), new Date(y, m, d, 21, 30).getTime())],
			day,
			new Date(y, m, d + 1).getTime(),
			21,
			7
		);
		return s.nightSleepMs;
	};

	it('starts the night at 21:00 on the 23-hour spring day', () => {
		expect(halfNight(2027, 2, 28)).toBe(30 * MIN);
	});

	it('starts the night at 21:00 on the 25-hour autumn day', () => {
		expect(halfNight(2026, 9, 25)).toBe(30 * MIN);
	});
});

describe('daySummary breast time', () => {
	it('adds up the clock minutes the journal rows show, not milliseconds', () => {
		// 10:00:40–10:05:20 left and 10:05:20–10:09:10 right: the row reads Ľ 5 · P 4, 9 min
		const at = (m: number, s: number) => new Date(2026, 10, 7, 10, m, s).getTime();
		const e = ev({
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
		const d = new Date(2026, 10, 7).getTime();
		expect(
			segmentMin(e.type === 'feed' && e.data.kind === 'breast' ? e.data.segments : [], null, 0)
		).toBe(9);
		// 8 min 30 s in milliseconds; the day says 9 min like its one row
		expect(daySummary([e], d, d + DAY).breastMs).toBe(9 * MIN);
	});
});

describe('nightEnding and regularity with a sleep still running', () => {
	const sleepDay = new Date(2026, 10, 20).getTime();
	const at = (h: number, m = 0, d = sleepDay) => new Date(d).setHours(h, m, 0, 0);
	const prevEve = sleepDay - DAY;

	it('has no wake-up time while the baby still sleeps', () => {
		// asleep since 20:00 yesterday, now 03:00
		const events = [sleep(at(20, 0, prevEve), null)];
		const night = nightEnding(events, sleepDay, at(3), 21, 7);
		expect(night.wokeUp).toBeNull();
		expect(night.asleep).toBe(true);
		expect(night.fellAsleep).toBe(at(20, 0, prevEve));
		const done = nightEnding([sleep(at(20, 0, prevEve), at(6))], sleepDay, at(9), 21, 7);
		expect(done.wokeUp).toBe(at(6));
		expect(done.asleep).toBe(false);
	});

	it('plots no morning for a night that is still running', () => {
		const events = [sleep(at(20, 0, prevEve), null)];
		const [r] = regularity(events, [prevEve], at(3));
		expect(r.bedtime).toBe(120);
		expect(r.morning).toBeNull();
	});
});

describe('nightEnding and regularity across a clock change', () => {
	it('reads the spring night by the clock', () => {
		// clocks go forward at 02:00 on 28 March 2027: 20:30 → 06:00 is 8 h 30 min
		const eve = new Date(2027, 2, 27).getTime();
		const morning = new Date(2027, 2, 28).getTime();
		const s = sleep(new Date(2027, 2, 27, 20, 30).getTime(), new Date(2027, 2, 28, 6, 0).getTime());
		const [r] = regularity([s], [eve], morning + DAY);
		expect(r.bedtime).toBe(150);
		expect(r.morning).toBe(12 * 60);
	});

	it('keeps the night window until 07:00 on the 25-hour day', () => {
		// clocks go back at 03:00 on 25 October 2026; a sleep at 06:30 still belongs to the night
		const day = new Date(2026, 9, 25).getTime();
		const late = sleep(
			new Date(2026, 9, 25, 6, 30).getTime(),
			new Date(2026, 9, 25, 7, 30).getTime()
		);
		const night = nightEnding([late], day, day + DAY, 21, 7);
		expect(night.sessions).toHaveLength(1);
	});
});
