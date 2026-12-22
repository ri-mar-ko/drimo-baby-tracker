import { describe, expect, it } from 'vitest';
import { DAY, MIN } from '../format';
import type { BabyEvent } from '../types';
import { learnCycle } from './cycle';

const now = Date.UTC(2026, 9, 29, 12);
let n = 0;
const sleep = (minutes: number, wokeBy?: 'self' | 'us', daysAgo = 1): BabyEvent => {
	const end = now - daysAgo * DAY;
	return {
		id: `s${n++}`,
		type: 'sleep',
		start: end - minutes * MIN,
		end,
		data: { wokeBy },
		createdBy: 'u',
		createdAt: 0,
		updatedAt: 0
	};
};

describe('learnCycle', () => {
	it('uses the age prior until there are 5 spontaneous wake-ups', () => {
		const r = learnCycle([sleep(62, 'self'), sleep(124, 'self'), sleep(60, 'us')], 55, now);
		expect(r).toEqual({ minutes: 55, samples: 2, learned: false });
	});

	it('learns a longer cycle from wake-ups at multiples of ~62 min, shrunk toward the prior', () => {
		const events = [62, 124, 63, 186, 61, 125].map((m) => sleep(m, 'self'));
		const r = learnCycle(events, 55, now);
		expect(r.learned).toBe(true);
		expect(r.samples).toBe(6);
		// median ≈ 62, weighted 6:5 with the prior 55 -> ~59
		expect(r.minutes).toBeGreaterThan(57);
		expect(r.minutes).toBeLessThan(62);
	});

	it('ignores sleeps we ended, very short ones and old ones', () => {
		const events = [
			...[60, 60, 60, 60, 60].map((m) => sleep(m, 'us')),
			sleep(15, 'self'),
			...[60, 60, 60, 60, 60].map((m) => sleep(m, 'self', 20))
		];
		expect(learnCycle(events, 55, now).learned).toBe(false);
	});
});
