import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN } from '../format';
import type { BabyEvent } from '../types';
import { capPlan, napChange, nightVsAverage, usual } from './usual';

const today = new Date(2026, 5, 15).getTime();
let n = 0;
const sleep = (start: number, end: number | null): BabyEvent =>
	({ id: `s${n++}`, type: 'sleep', start, end, data: {} }) as BabyEvent;
const at = (day: number, h: number, m = 0) => today + day * DAY + h * HOUR + m * MIN;

/** Night 19:30–06:30 and naps at 9:00 (1 h), 12:30 (1 h 30) and 16:00 (30 min). */
function regular(
	days: number,
	naps: [number, number][] = [
		[9, 60],
		[12.5, 90],
		[16, 30]
	]
) {
	const out: BabyEvent[] = [];
	for (let d = -days; d < 0; d++) {
		out.push(sleep(at(d - 1, 19, 30), at(d, 6, 30)));
		for (const [h, min] of naps) out.push(sleep(at(d, h), at(d, h) + min * MIN));
	}
	out.push(sleep(at(-1, 19, 30), at(0, 6, 30)));
	return out;
}
const base = { ageDays: 200, nightStartHour: 19, nightEndHour: 7 };

describe('usual', () => {
	it('says nothing for a young baby or with too few days', () => {
		const events = regular(14);
		expect(usual({ ...base, events, now: at(0, 8), ageDays: 60 }).asleepAround).toBeNull();
		expect(usual({ ...base, events: regular(3), now: at(0, 8) }).asleepAround).toBeNull();
	});

	it('expects the first nap after the usual time awake', () => {
		const u = usual({ ...base, events: regular(14), now: at(0, 8) });
		// Awake 2 h 30 min before the first nap on every day: 06:30 + 2:30.
		expect(u.asleepAround).toEqual({ at: at(0, 9), kind: 'nap' });
	});

	it('follows a late wake-up: the time awake counts, not the clock', () => {
		const events = regular(14);
		events.at(-1)!.end = at(0, 7, 10);
		expect(usual({ ...base, events, now: at(0, 8) }).asleepAround?.at).toBe(at(0, 9, 40));
	});

	it('expects bedtime once the usual naps are done', () => {
		const events = [
			...regular(14),
			sleep(at(0, 9), at(0, 10)),
			sleep(at(0, 12, 30), at(0, 14)),
			sleep(at(0, 16), at(0, 16, 30))
		];
		expect(usual({ ...base, events, now: at(0, 17) }).asleepAround).toEqual({
			at: at(0, 19, 30),
			kind: 'night'
		});
	});

	it('says how long this nap usually lasts while asleep', () => {
		const events = [...regular(14), sleep(at(0, 9), at(0, 10)), sleep(at(0, 12, 40), null)];
		const u = usual({ ...base, events, now: at(0, 13) });
		expect(u.sleepsFor).toEqual({ ms: 90 * MIN, until: at(0, 14, 10), kind: 'nap' });
		expect(u.asleepAround).toBeNull();
	});

	it('goes quiet when the expected time is long past', () => {
		expect(usual({ ...base, events: regular(14), now: at(0, 10, 30) }).asleepAround).toBeNull();
	});
});

describe('usual at night', () => {
	it('expects nothing after a night waking', () => {
		const events = regular(14);
		events.at(-1)!.end = at(0, 1);
		expect(usual({ ...base, events, now: at(0, 1, 10) }).asleepAround).toBeNull();
	});
});

describe('nightVsAverage', () => {
	it('compares the night with the seven before it', () => {
		const events = regular(10);
		// Last night an hour shorter.
		events.at(-1)!.end = at(0, 5, 30);
		const c = nightVsAverage(events, today, at(0, 8), 19, 7)!;
		expect(c.totalMs).toBe(10 * HOUR);
		expect(c.averageMs).toBe(11 * HOUR);
		expect(c.nights).toBe(7);
	});

	it('needs three earlier nights', () => {
		expect(nightVsAverage(regular(2), today, at(0, 8), 19, 7)).toBeNull();
	});
});

describe('napChange', () => {
	it('reports a change in the usual number of naps', () => {
		const events = [
			...regular(14).filter((e) => e.start < at(-7, 0)),
			...regular(7, [
				[9.5, 80],
				[14, 90]
			])
		];
		expect(napChange(events, at(0, 8), 19, 7)).toEqual({ from: 3, to: 2 });
	});

	it('is quiet when nothing changed or a week is thin', () => {
		expect(napChange(regular(14), at(0, 8), 19, 7)).toBeNull();
		expect(napChange(regular(9), at(0, 8), 19, 7)).toBeNull();
	});
});

describe('capPlan', () => {
	const input = { now: at(0, 13), cycleMin: 50, nightStartHour: 19, nightEndHour: 7 };

	it('is off without the parents numbers', () => {
		expect(capPlan({ ...input, sleepStart: at(0, 12) })).toBeNull();
		expect(capPlan({ ...input, sleepStart: at(0, 20), napCapMin: 120 })).toBeNull();
	});

	it('wakes at the last full cycle before the nap cap', () => {
		const p = capPlan({ ...input, sleepStart: at(0, 12), napCapMin: 120 })!;
		expect(p.kind).toBe('nap');
		expect(p.target).toBe(at(0, 14));
		expect(p.suggested).toBe(at(0, 13, 40));
		expect(p.window).toEqual({ from: at(0, 13, 30), to: at(0, 13, 50) });
	});

	it('uses the cap itself when a cycle end would cut the nap short', () => {
		const p = capPlan({ ...input, sleepStart: at(0, 12), napCapMin: 90 })!;
		expect(p.suggested).toBe(at(0, 13, 30));
		expect(p.window.to).toBe(at(0, 13, 30));
	});

	it('wakes for the morning time after a night sleep', () => {
		const p = capPlan({ ...input, sleepStart: at(-1, 19, 30), morningWakeMin: 7 * 60 })!;
		expect(p.kind).toBe('morning');
		expect(p.target).toBe(at(0, 7));
		expect(p.window.to).toBeLessThanOrEqual(at(0, 7));
		expect(capPlan({ ...input, sleepStart: at(0, 5, 30), morningWakeMin: 7 * 60 })).toBeNull();
	});

	it('wakes for the morning only when the morning time is still ahead', () => {
		// Night 21–07, morning wake 6:00. A sleep at 6:30 is past it: no plan for tomorrow.
		const night = { ...input, nightStartHour: 21, nightEndHour: 7, morningWakeMin: 6 * 60 };
		expect(capPlan({ ...night, sleepStart: at(0, 6, 30) })).toBeNull();
		// An evening sleep wakes the next morning, one after midnight the same morning.
		expect(capPlan({ ...night, sleepStart: at(0, 21, 30) })!.target).toBe(at(1, 6));
		expect(capPlan({ ...night, sleepStart: at(0, 1) })!.target).toBe(at(0, 6));
	});

	it('keeps the morning time on the clock-change night', () => {
		// 2027-03-28 has 23 hours: asleep at 1:00, wake at 7:00 local.
		const p = capPlan({
			...input,
			now: new Date(2027, 2, 28, 1, 30).getTime(),
			sleepStart: new Date(2027, 2, 28, 1).getTime(),
			morningWakeMin: 7 * 60
		})!;
		expect(p.target).toBe(new Date(2027, 2, 28, 7).getTime());
	});
});

describe('usual across the clock change', () => {
	const night = (y: number, m: number, d: number, h: number, min: number) =>
		sleep(new Date(y, m, d, h, min).getTime(), new Date(y, m, d + 1, 6, 30).getTime());

	it('expects the usual bedtime on the spring-forward day', () => {
		const events = [21, 22, 23, 24, 25, 26, 27].map((d) => night(2027, 2, d, 20, 30));
		const u = usual({ ...base, events, now: new Date(2027, 2, 28, 12).getTime() });
		expect(u.asleepAround).toEqual({ at: new Date(2027, 2, 28, 20, 30).getTime(), kind: 'night' });
	});

	it('reads a bedtime on the 25-hour day by the clock', () => {
		// The median is the 20:30 of 25 October.
		const events = [
			night(2026, 9, 23, 20, 0),
			night(2026, 9, 24, 20, 0),
			night(2026, 9, 25, 20, 30),
			night(2026, 9, 26, 21, 0),
			night(2026, 9, 27, 21, 0)
		];
		const u = usual({ ...base, events, now: new Date(2026, 9, 28, 12).getTime() });
		expect(u.asleepAround).toEqual({ at: new Date(2026, 9, 28, 20, 30).getTime(), kind: 'night' });
	});
});
