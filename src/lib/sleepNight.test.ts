import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN } from './format';
import { proposeNightHours, sleepDay, startsAtNight } from './sleepNight';
import type { BabyEvent } from './types';

// Mid-November: the two weeks before it hold no clock change.
const day = new Date(2026, 10, 20).getTime();
let n = 0;
const sleep = (start: number, end: number | null): BabyEvent => ({
	id: `s${n++}`,
	type: 'sleep',
	start,
	end,
	data: {},
	createdBy: 'u',
	createdAt: start,
	updatedAt: start
});
const at = (h: number, m = 0, d = day) => d + h * HOUR + m * MIN;

describe('startsAtNight', () => {
	it('goes by the hour the sleep starts in', () => {
		expect(startsAtNight(at(21), 21, 7)).toBe(true);
		expect(startsAtNight(at(6, 59), 21, 7)).toBe(true);
		expect(startsAtNight(at(7), 21, 7)).toBe(false);
		expect(startsAtNight(at(20, 59), 21, 7)).toBe(false);
	});
});

describe('sleepDay', () => {
	const events = [
		// the night ending this morning: 20:30 to 01:00, 01:30 to 06:30
		sleep(at(20, 30, day - DAY), at(1)),
		sleep(at(1, 30), at(6, 30)),
		sleep(at(9), at(10, 10)),
		sleep(at(13), at(14, 30)),
		sleep(at(20, 15), at(20, 40)),
		sleep(at(21, 10), null)
	];
	const now = at(22);
	const d = sleepDay(events, day, now, 21, 7);

	it('counts naps as the sleeps that start in the day hours', () => {
		expect(d.naps).toBe(3);
		expect(d.napMs).toBe((70 + 90 + 25) * MIN);
	});

	it('takes the longest stretch and the wake-ups from the night that ended this morning', () => {
		expect(d.longestNightMs).toBe(5 * HOUR);
		expect(d.nightWakeUps).toBe(1);
	});

	it('reads bedtime as the first night sleep of the evening', () => {
		expect(d.bedtime).toBe(at(21, 10));
		expect(sleepDay(events, day, at(15), 21, 7).bedtime).toBe(at(21, 10));
		expect(sleepDay(events.slice(0, 4), day, at(15), 21, 7).bedtime).toBeNull();
	});
});

describe('proposeNightHours', () => {
	const now = at(12);
	const nights = (count: number, bedH: number, bedM: number, wakeH: number) =>
		Array.from({ length: count }, (_, i) => {
			const d = day - (i + 1) * DAY;
			return sleep(at(bedH, bedM, d), at(wakeH, 0, d + DAY));
		});

	it('needs at least five nights', () => {
		expect(proposeNightHours(nights(4, 20, 0, 6), now)).toBeNull();
	});

	it('proposes whole hours around the usual bedtime and morning', () => {
		expect(proposeNightHours(nights(8, 19, 40, 6), now)).toEqual({
			nightStartHour: 20,
			nightEndHour: 6
		});
	});

	it('stays inside the hours the settings offer', () => {
		const p = proposeNightHours(nights(8, 23, 50, 11), now);
		expect(p).toEqual({ nightStartHour: 23, nightEndHour: 10 });
	});
});
