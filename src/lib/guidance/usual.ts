// What this baby usually does, from the baby's own last two weeks: when the next
// sleep tends to start, how long a sleep tends to last, how the night compares
// with the baby's own week, and whether the number of naps has changed.
// Nothing here comes from an age table, and none of it is a score.
import { DAY, HOUR, MIN, addDays, atTime, startOfDay } from '../format';
import { isNightSleep, nightEnding, startsAtNight } from '../sleepNight';
import type { BabyEvent, Ms } from '../types';

/** Before about 3 months there is too little rhythm to speak of "usually". */
export const USUAL_FROM_DAYS = 91;
/** Days looked at, and the fewest examples a statement needs. */
export const USUAL_DAYS = 14;
export const MIN_SAMPLES = 5;

export interface UsualInput {
	events: BabyEvent[];
	now: Ms;
	ageDays: number;
	nightStartHour: number;
	nightEndHour: number;
}

export interface Usual {
	/** Awake: when the next sleep usually starts. */
	asleepAround: { at: Ms; kind: 'nap' | 'night' } | null;
	/** Asleep: how long this sleep usually lasts, and when that would be. */
	sleepsFor: { ms: Ms; until: Ms; kind: 'nap' | 'night' } | null;
}

const median = (xs: number[]) => {
	const s = xs.toSorted((a, b) => a - b);
	const m = Math.floor(s.length / 2);
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const enough = (xs: number[]) => (xs.length >= MIN_SAMPLES ? median(xs) : null);
/** Minutes after midnight by the clock, so a 23 h or 25 h day reads the same. */
const minuteOfDay = (ms: Ms) => {
	const d = new Date(ms);
	return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
};
/** The clock time `min` minutes after midnight on `day`. */
const onClock = (day: Ms, min: number) => atTime(day, Math.floor(min / 60), min % 60);

interface Sleep {
	start: Ms;
	end: Ms;
	night: boolean;
}

/** The last two weeks, one entry per day: its naps (with the time awake before each) and bedtime. */
function history(i: UsualInput) {
	const today = startOfDay(i.now);
	const from = addDays(today, -USUAL_DAYS);
	const sleeps: Sleep[] = i.events
		.filter((e) => e.type === 'sleep' && !e.deleted && e.end !== null && e.start >= from - DAY)
		.map((e) => ({
			start: e.start,
			end: e.end!,
			night: isNightSleep(e.start, e.end!, i.nightStartHour, i.nightEndHour)
		}))
		.sort((a, b) => a.start - b.start);
	const days = Array.from({ length: USUAL_DAYS }, (_, k) => addDays(from, k)).map((day) => {
		const mine = sleeps.filter((s) => s.start >= day && s.start < addDays(day, 1));
		const naps = mine
			.filter((s) => !s.night)
			.map((s) => {
				const before = sleeps.findLast((p) => p.end <= s.start);
				const awake = before ? s.start - before.end : null;
				return { ...s, awake: awake !== null && awake < 8 * HOUR ? awake : null };
			});
		// The evening's first night sleep; one after midnight belongs to the night before.
		// An early bedtime starts up to two hours before the night hour.
		const bed = mine.find((s) => s.night && new Date(s.start).getHours() >= i.nightStartHour - 2);
		return { day, naps, bed, logged: mine.length > 0 };
	});
	return { sleeps, days: days.filter((d) => d.logged), today };
}

export function usual(i: UsualInput): Usual {
	const none: Usual = { asleepAround: null, sleepsFor: null };
	if (i.ageDays < USUAL_FROM_DAYS) return none;
	const { sleeps, days, today } = history(i);
	if (days.length < MIN_SAMPLES) return none;

	const running = i.events.find((e) => e.type === 'sleep' && !e.deleted && e.end === null);
	const todays = sleeps.filter((s) => s.start >= today);
	const napsToday = todays.filter((s) => !s.night).length;
	const usualNaps = Math.round(median(days.map((d) => d.naps.length)));
	const bedtime = enough(days.flatMap((d) => (d.bed ? [minuteOfDay(d.bed.start)] : [])));

	if (running) {
		const night = startsAtNight(running.start, i.nightStartHour, i.nightEndHour);
		let ms: number | null;
		if (night) {
			// The first stretch of the night and the later ones are different lengths.
			const first = !sleeps.some(
				(s) => s.night && s.end <= running.start && running.start - s.end < 3 * HOUR
			);
			ms = enough(
				days.flatMap((d) => {
					if (!d.bed) return [];
					const bed = d.bed;
					if (first) return [bed.end - bed.start];
					return sleeps
						.filter((s) => s.night && s.start > bed.start && s.start < bed.start + 14 * HOUR)
						.map((s) => s.end - s.start);
				})
			);
		} else {
			// This nap of the day if there are enough of them, else any nap.
			ms =
				enough(days.flatMap((d) => (d.naps[napsToday] ? [d.naps[napsToday]] : [])).map(len)) ??
				enough(days.flatMap((d) => d.naps).map(len));
		}
		if (ms === null) return none;
		ms = Math.round(ms / (5 * MIN)) * 5 * MIN;
		return {
			asleepAround: null,
			sleepsFor: { ms, until: running.start + ms, kind: night ? 'night' : 'nap' }
		};
	}

	// Awake in the night hours is a night waking, not the start of a day.
	if (startsAtNight(i.now, i.nightStartHour, i.nightEndHour) && new Date(i.now).getHours() < 12)
		return none;
	const lastWake = sleeps.at(-1)?.end ?? null;
	const bedAt = bedtime === null ? null : onClock(today, Math.round(bedtime / 5) * 5);
	let around: Usual['asleepAround'] = null;
	if (lastWake !== null && lastWake >= today && napsToday < usualNaps) {
		const awake =
			enough(
				days.flatMap((d) => {
					const a = d.naps[napsToday]?.awake;
					return a ? [a] : [];
				})
			) ?? enough(days.flatMap((d) => d.naps.flatMap((n) => (n.awake ? [n.awake] : []))));
		if (awake !== null) {
			const at = Math.round((lastWake + awake) / (5 * MIN)) * 5 * MIN;
			// A nap that would start close to bedtime is the night.
			if (bedAt === null || at < bedAt - HOUR) around = { at, kind: 'nap' };
		}
	}
	if (!around && bedAt !== null) around = { at: bedAt, kind: 'night' };
	// Long past: the day went differently, say nothing.
	if (around && around.at < i.now - HOUR) around = null;
	// Tonight's sleep is over or under way: nothing more to expect today.
	if (around?.kind === 'night' && todays.some((s) => s.night && s.start >= around!.at - 2 * HOUR))
		around = null;
	return { asleepAround: around, sleepsFor: null };
}

const len = (s: { start: Ms; end: Ms }) => s.end - s.start;

export interface NightCompare {
	/** Sleep in the night ending on the chosen day. */
	totalMs: Ms;
	/** The mean of the seven nights before it that have sleep logged. */
	averageMs: Ms;
	/** How many of those seven nights there were. */
	nights: number;
}

/** The night against the baby's own week. Null with fewer than three earlier nights. */
export function nightVsAverage(
	events: BabyEvent[],
	day: Ms,
	now: Ms,
	nightStartHour: number,
	nightEndHour: number
): NightCompare | null {
	// A night still going on is shorter than the baby's nights only because it is not over.
	const tonight = nightEnding(events, day, now, nightStartHour, nightEndHour);
	if (tonight.asleep || now < atTime(day, nightEndHour, 0)) return null;
	const total = (d: Ms) => nightEnding(events, d, now, nightStartHour, nightEndHour).totalMs;
	const earlier = Array.from({ length: 7 }, (_, k) => total(addDays(day, -(k + 1)))).filter(
		(ms) => ms > 0
	);
	const totalMs = total(day);
	if (earlier.length < 3 || totalMs === 0) return null;
	return {
		totalMs,
		averageMs: earlier.reduce((a, b) => a + b, 0) / earlier.length,
		nights: earlier.length
	};
}

/**
 * The usual number of naps this week against the week before, when it has
 * changed. Only days with sleep logged count, and each week needs five of them.
 */
export function napChange(
	events: BabyEvent[],
	now: Ms,
	nightStartHour: number,
	nightEndHour: number
): { from: number; to: number } | null {
	const today = startOfDay(now);
	const count = (day: Ms) => {
		const mine = events.filter(
			(e) => e.type === 'sleep' && !e.deleted && e.start >= day && e.start < addDays(day, 1)
		);
		if (mine.length === 0) return null;
		return mine.filter((e) => !isNightSleep(e.start, e.end ?? now, nightStartHour, nightEndHour))
			.length;
	};
	const week = (offset: number) =>
		Array.from({ length: 7 }, (_, k) => count(addDays(today, -(offset + k + 1)))).filter(
			(n): n is number => n !== null
		);
	const recent = week(0);
	const before = week(7);
	if (recent.length < MIN_SAMPLES || before.length < MIN_SAMPLES) return null;
	const to = Math.round(median(recent));
	const from = Math.round(median(before));
	return from === to ? null : { from, to };
}

export interface CapInput {
	sleepStart: Ms;
	now: Ms;
	cycleMin: number;
	nightStartHour: number;
	nightEndHour: number;
	/** The parents' longest nap, in minutes. */
	napCapMin?: number;
	/** The parents' morning wake time, in minutes after midnight. */
	morningWakeMin?: number;
}

export interface CapPlan {
	kind: 'nap' | 'morning';
	/** The parents' own time: the end of the cap, or the morning wake time. */
	target: Ms;
	/** End of the last full cycle before the target (the target itself if none fits). */
	suggested: Ms;
	window: { from: Ms; to: Ms };
}

/**
 * When to wake for the parents' own nap cap or morning time. The number is
 * theirs; the cycle model only shapes the window before it, as for the feed limit.
 */
export function capPlan(i: CapInput): CapPlan | null {
	const night = startsAtNight(i.sleepStart, i.nightStartHour, i.nightEndHour);
	let target: Ms;
	if (night) {
		if (i.morningWakeMin === undefined) return null;
		// An evening sleep wakes the next morning; one after midnight this morning,
		// and none once this morning's time has passed.
		const evening = new Date(i.sleepStart).getHours() >= i.nightStartHour;
		const day = startOfDay(i.sleepStart);
		target = onClock(evening ? addDays(day, 1) : day, i.morningWakeMin);
		// A sleep that starts shortly before the morning time isn't a night to cut.
		if (target - i.sleepStart < 2 * HOUR) return null;
	} else {
		if (i.napCapMin === undefined) return null;
		target = i.sleepStart + i.napCapMin * MIN;
	}
	const cycle = i.cycleMin * MIN;
	const cycles = Math.floor((target - i.sleepStart) / cycle);
	const end = i.sleepStart + cycles * cycle;
	// A cycle end more than half a cycle before the target would cut the sleep short.
	const suggested = cycles >= 1 && target - end <= cycle / 2 ? end : target;
	const spread = 10 * MIN;
	return {
		kind: night ? 'morning' : 'nap',
		target,
		suggested,
		window: {
			from: Math.max(i.sleepStart, suggested - spread),
			to: Math.min(target, suggested + spread)
		}
	};
}
