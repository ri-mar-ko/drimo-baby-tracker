// Learn the baby's own sleep-cycle length from sleeps they woke from by themselves.
// Heuristic (not proven to beat the age table): each spontaneous wake-up
// happens near a cycle boundary, so duration / round(duration / prior) is one
// cycle estimate. Median of recent estimates, shrunk toward the age prior.
import { DAY, MIN } from '../format';
import type { BabyEvent, Ms } from '../types';

export interface CycleEstimate {
	/** Cycle length in minutes to use for suggestions. */
	minutes: number;
	/** Number of spontaneous wake-ups the estimate is based on. */
	samples: number;
	/** True once there are enough samples to move away from the age value. */
	learned: boolean;
}

const MIN_SAMPLES = 5;
const PRIOR_WEIGHT = 5;
const WINDOW = 14 * DAY;

export function learnCycle(events: BabyEvent[], priorMin: number, now: Ms): CycleEstimate {
	const estimates: number[] = [];
	for (const e of events) {
		if (e.type !== 'sleep' || e.deleted || e.end === null || e.data.wokeBy !== 'self') continue;
		if (e.end < now - WINDOW) continue;
		const d = (e.end - e.start) / MIN;
		// Too short to be a full cycle, or too long to count cycles reliably.
		if (d < 25 || d > 4 * priorMin) continue;
		estimates.push(d / Math.max(1, Math.round(d / priorMin)));
	}
	const n = estimates.length;
	if (n < MIN_SAMPLES) return { minutes: priorMin, samples: n, learned: false };

	estimates.sort((a, b) => a - b);
	const mid = Math.floor(n / 2);
	const median = n % 2 ? estimates[mid] : (estimates[mid - 1] + estimates[mid]) / 2;
	const clamped = Math.min(80, Math.max(40, median));
	const minutes = Math.round((n * clamped + PRIOR_WEIGHT * priorMin) / (n + PRIOR_WEIGHT));
	return { minutes, samples: n, learned: true };
}
