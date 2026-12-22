import type { FeedLimit, Ms } from '#lib/types.ts';
import { pastNewborn } from './stages';
import {
	NEWBORN_MAX_GAP_MIN,
	breastIntervalMin,
	lookup,
	sleepCycleMin,
	wakeWindowMin
} from './tables';

const MIN = 60_000;

export interface SuggestInput {
	ageDays: number;
	now: Ms;
	/** Start of the most recent feed (feed intervals run start to start). */
	lastFeedStart: Ms | null;
	/** Start of the running sleep, if the baby is asleep. */
	sleepStart: Ms | null;
	/** End of the last sleep, if awake. */
	lastWake: Ms | null;
	maxFeedGapMin: number;
	weightRegained: boolean;
	/** With these two, a low birth weight keeps the newborn limit until released. */
	birthWeightG?: number;
	wakingReleased?: boolean;
	/** When the parents' own limit applies; 'all' when left out. */
	feedLimit?: FeedLimit;
	/** Own gap for a sleep started in the night hours (awake: a feed started in them); the day gap when left out. */
	maxFeedGapNightMin?: number;
	/** Night hours, for the daytime-only limit and the night gap. */
	nightStartHour?: number;
	nightEndHour?: number;
	/** Learned cycle length; falls back to the age table. */
	cycleMin?: number;
	/** Parents picked this cycle to wake at; ignored past the limit. */
	wakeCycle?: number;
}

export interface Suggestion {
	/** Latest time to feed: last feed start + effective gap. Null without a limit. */
	latest: Ms | null;
	/**
	 * required: the newborn limit; own: the parents' limit applies to this feed;
	 * off: no limit now (switched off, or daytime only and this is the night).
	 */
	limit: 'required' | 'own' | 'off';
	/** Effective gap in minutes (day or night) after the newborn safety clamp. */
	gapMin: number;
	/** True while the newborn clamp applies (must wake to feed). */
	mustWake: boolean;
	/** Typical hunger window from age-based interval (for awake babies). */
	hungryFrom: Ms | null;
	sleep: null | {
		cycleMin: number;
		/** When to wake: the picked cycle's end, or `recommended`. */
		suggested: Ms;
		/** End of the last full cycle before `latest`. */
		recommended: Ms;
		/** The cycle `suggested` closes. */
		wakeCycle: number;
		/** Window around `suggested` (±10 min for cycles 1-2, ±15 after), never past `latest`. */
		window: { from: Ms; to: Ms };
		cyclesDone: number;
		cyclesPlanned: number;
	};
	/** Typical next-sleep window from wake windows (low confidence). */
	nextSleep: null | { from: Ms; to: Ms };
}

function isNight(ms: Ms, startHour: number, endHour: number): boolean {
	const h = new Date(ms).getHours();
	return h >= startHour || h < endHour;
}

export function suggest(i: SuggestInput): Suggestion {
	const mustWake = !pastNewborn(i);
	const clamp = (min: number) => (mustWake ? Math.min(min, NEWBORN_MAX_GAP_MIN) : min);
	const dayGapMin = clamp(i.maxFeedGapMin);
	const night = (ms: Ms) => isNight(ms, i.nightStartHour ?? 21, i.nightEndHour ?? 7);
	const mode = mustWake ? 'all' : (i.feedLimit ?? 'all');
	// Day or night goes by what the limit is about: a running sleep by when it
	// started (an afternoon nap stays on the day limit however long it runs),
	// otherwise the last feed by when it started.
	const atNight = night(i.sleepStart ?? i.lastFeedStart ?? i.now);
	const gapMin =
		mode === 'all' && atNight ? clamp(i.maxFeedGapNightMin ?? i.maxFeedGapMin) : dayGapMin;
	const deadline = i.lastFeedStart === null ? null : i.lastFeedStart + gapMin * MIN;
	const applies = mode === 'all' || (mode === 'day' && !atNight);
	const limit = mustWake ? 'required' : applies ? 'own' : 'off';
	const latest = applies ? deadline : null;
	const [intMin] = lookup(breastIntervalMin, i.ageDays);
	const hungryFrom = i.lastFeedStart === null ? null : i.lastFeedStart + intMin * MIN;

	let sleep: Suggestion['sleep'] = null;
	// Without a limit there is nothing to wake for: no wake time, no cycles.
	if (i.sleepStart !== null && applies) {
		const cycleMin = i.cycleMin ?? lookup(sleepCycleMin, i.ageDays);
		const cycle = cycleMin * MIN;
		const elapsed = Math.max(0, i.now - i.sleepStart);
		const cyclesDone = Math.floor(elapsed / cycle);

		let suggested: Ms;
		let cyclesPlanned: number;
		if (latest === null) {
			// No feed logged yet: just point at the end of the current cycle.
			cyclesPlanned = cyclesDone + 1;
			suggested = i.sleepStart + cyclesPlanned * cycle;
		} else {
			cyclesPlanned = Math.floor((latest - i.sleepStart) / cycle);
			// Fewer than one full cycle fits before the deadline: wake at the deadline,
			// or at once when the deadline had passed before the baby fell asleep.
			suggested =
				cyclesPlanned >= 1 ? i.sleepStart + cyclesPlanned * cycle : Math.max(latest, i.sleepStart);
			cyclesPlanned = Math.max(cyclesPlanned, 1);
		}
		const recommended = suggested;
		// A picked cycle counts only if a limit exists and it ends by the limit.
		const picked =
			latest !== null &&
			i.wakeCycle !== undefined &&
			i.wakeCycle >= 1 &&
			i.sleepStart + i.wakeCycle * cycle <= latest
				? i.wakeCycle
				: null;
		if (picked !== null) suggested = i.sleepStart + picked * cycle;
		const wakeCycle = picked ?? cyclesPlanned;
		// A fixed cycle model drifts (~±10-15 min per cycle), so show a window.
		const spread = (wakeCycle <= 2 ? 10 : 15) * MIN;
		// Never backwards: past the deadline the window shrinks to the wake time.
		const to =
			latest === null
				? suggested + spread
				: Math.max(suggested, Math.min(latest, suggested + spread));
		const window = { from: Math.min(to, Math.max(i.sleepStart, suggested - spread)), to };
		sleep = {
			cycleMin,
			suggested,
			recommended,
			wakeCycle,
			window,
			cyclesDone,
			cyclesPlanned
		};
	}

	let nextSleep: Suggestion['nextSleep'] = null;
	if (i.sleepStart === null && i.lastWake !== null) {
		const [a, b] = lookup(wakeWindowMin, i.ageDays);
		nextSleep = { from: i.lastWake + a * MIN, to: i.lastWake + b * MIN };
	}

	return { latest, limit, gapMin, mustWake, hungryFrom, sleep, nextSleep };
}
