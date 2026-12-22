// Night-level sleep facts: the night *ending* on a given day, and the
// bedtime / morning wake time per day for the regularity chart.
import { DAY, HOUR, addDays, atTime, MIN, startOfDay } from './format';
import type { BabyEvent, Ms } from './types';

/** Day and night rhythm appears at about 6-8 weeks; before that a night summary says little. */
export const NIGHT_FROM_DAYS = 42;
/**
 * The daily rhythm settles at about 6-12 weeks (docs/research/age-guidance-sleep-2026-11.md);
 * until then the regularity chart says so.
 */
export const RHYTHM_SETTLES_DAYS = 84;

export interface Night {
	from: Ms;
	to: Ms;
	sessions: { start: Ms; end: Ms; id: string }[];
	totalMs: number;
	longestMs: number;
	fellAsleep: Ms | null;
	/** Null while the last sleep is still running: the baby has not woken yet. */
	wokeUp: Ms | null;
	/** The last sleep of the night is still running. */
	asleep: boolean;
	/** Times the baby woke and went back to sleep (usually feeds). */
	wakeUps: number;
}

/**
 * Night ending on `day`: the sleeps of that night, from the evening before to
 * the morning. An early bedtime (up to two hours before the night hour) belongs
 * to it; a catnap in those two hours that ends before the night does not.
 */
export function nightEnding(
	events: BabyEvent[],
	day: Ms,
	now: Ms,
	nightStartHour = 21,
	nightEndHour = 7
): Night {
	// By the clock, so the window holds on the nights the clocks change.
	const from = atTime(addDays(day, -1), nightStartHour - 2, 0);
	const startUntil = atTime(day, nightEndHour, 0);
	const to = atTime(day, nightEndHour + 2, 0);
	const sleeps = events
		.filter(
			(e) =>
				e.type === 'sleep' &&
				!e.deleted &&
				e.start >= from &&
				e.start < startUntil &&
				isNightSleep(e.start, e.end ?? now, nightStartHour, nightEndHour)
		)
		.sort((a, b) => a.start - b.start);
	const sessions = sleeps.map((e) => ({ id: e.id, start: e.start, end: e.end ?? now }));
	const asleep = sleeps.at(-1)?.end === null;
	const totalMs = sessions.reduce((a, s) => a + s.end - s.start, 0);
	return {
		from,
		to: Math.max(to, sessions.at(-1)?.end ?? 0),
		sessions,
		totalMs,
		longestMs: Math.max(0, ...sessions.map((s) => s.end - s.start)),
		fellAsleep: sessions[0]?.start ?? null,
		wokeUp: asleep ? null : (sessions.at(-1)?.end ?? null),
		asleep,
		wakeUps: Math.max(0, sessions.length - 1)
	};
}

/**
 * Bedtime = first sleep of at least 45 min starting 18:00–01:00 on that evening.
 * Morning = end of the last sleep that started before 07:00 the next morning.
 * Returned as minutes after 18:00 so the axis does not break at midnight.
 */
export function regularity(events: BabyEvent[], days: Ms[], now: Ms) {
	const sleeps = events
		.filter((e) => e.type === 'sleep' && !e.deleted)
		.map((e) => ({ start: e.start, end: e.end }))
		.sort((a, b) => a.start - b.start);
	return days.map((d) => {
		const next = addDays(d, 1);
		const eveFrom = atTime(d, 18, 0);
		const eveTo = atTime(next, 1, 0);
		const bed = sleeps.find(
			(s) => s.start >= eveFrom && s.start < eveTo && (s.end ?? now) - s.start >= 45 * MIN
		);
		const night = sleeps.filter((s) => s.start >= eveFrom && s.start < atTime(next, 7, 0));
		const morning = night.at(-1);
		return {
			day: d,
			bedtime: bed ? clockMinAfter18(d, bed.start) : null,
			// A sleep still running has no morning yet: the baby is asleep.
			morning:
				morning && morning.end !== null && morning.end <= now
					? clockMinAfter18(d, morning.end)
					: null
		};
	});
}

/** Minutes after 18:00 on `day` as the clock reads them, also across a clock change. */
function clockMinAfter18(day: Ms, t: Ms): number {
	const days = Math.round((startOfDay(t) - day) / DAY);
	const d = new Date(t);
	return days * 24 * 60 + d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60 - 18 * 60;
}

export interface SleepDay {
	/** Sleeps of this day that are not night sleep (see isNightSleep). */
	naps: number;
	napMs: Ms;
	/** Longest unbroken sleep of the night ending this morning. */
	longestNightMs: Ms;
	/** Logged wake-ups in that night. */
	nightWakeUps: number;
	/** When the night that begins this evening started, once it has. */
	bedtime: Ms | null;
}

const hourOf = (ms: Ms) => new Date(ms).getHours();
/** The clock says night at this moment. For a whole sleep use isNightSleep. */
export const startsAtNight = (start: Ms, nightStartHour: number, nightEndHour: number) =>
	hourOf(start) >= nightStartHour || hourOf(start) < nightEndHour;

/** How long before the night hour a sleep may start and still be the bedtime. */
const EARLY_BEDTIME_H = 2;
/** ...and how far into the night it must run: a nap that ends minutes after the hour stays a nap. */
const INTO_NIGHT = HOUR;

/**
 * Night sleep or nap. A sleep is night sleep when it starts in the night hours,
 * or up to two hours before them and runs at least an hour into them: a bedtime
 * at 20:40 with the night set to 21:00 is the night, not a fourth nap. A short
 * sleep before the night (down at 20:45, woken at 21:35 for a feed) is a nap.
 * `end` is now for a sleep still running.
 */
export function isNightSleep(
	start: Ms,
	end: Ms,
	nightStartHour: number,
	nightEndHour: number
): boolean {
	if (startsAtNight(start, nightStartHour, nightEndHour)) return true;
	const nightFrom = atTime(start, nightStartHour, 0);
	return (
		start >= atTime(start, nightStartHour - EARLY_BEDTIME_H, 0) && end >= nightFrom + INTO_NIGHT
	);
}

/** The evening's bedtime among the sleeps of one day: its first night sleep before midnight. */
const isBedtime = (s: { start: Ms; end: Ms }, nightStartHour: number, nightEndHour: number) =>
	hourOf(s.start) >= nightStartHour - EARLY_BEDTIME_H &&
	isNightSleep(s.start, s.end, nightStartHour, nightEndHour);

/** The day in naps and night: what leads the screen once waking to feed is over. */
export function sleepDay(
	events: BabyEvent[],
	day: Ms,
	now: Ms,
	nightStartHour = 21,
	nightEndHour = 7
): SleepDay {
	const sleeps = events
		.filter((e) => e.type === 'sleep' && !e.deleted && e.start >= day && e.start < addDays(day, 1))
		.map((e) => ({ start: e.start, end: e.end ?? now }))
		.sort((a, b) => a.start - b.start);
	const naps = sleeps.filter((s) => !isNightSleep(s.start, s.end, nightStartHour, nightEndHour));
	const night = nightEnding(events, day, now, nightStartHour, nightEndHour);
	// The evening's first night sleep; one after midnight belongs to the morning.
	const bed = sleeps.find((s) => isBedtime(s, nightStartHour, nightEndHour));
	return {
		naps: naps.length,
		napMs: naps.reduce((a, s) => a + s.end - s.start, 0),
		longestNightMs: night.longestMs,
		nightWakeUps: night.wakeUps,
		bedtime: bed?.start ?? null
	};
}

const median = (xs: number[]) => {
	const s = xs.toSorted((a, b) => a - b);
	const m = Math.floor(s.length / 2);
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Fewer nights than this say too little to propose night hours from. */
const MIN_NIGHTS = 5;

/**
 * Night hours as the baby actually sleeps: the median bedtime and morning of the
 * last 14 days, to whole hours. Only a proposal; the parents confirm it. Null
 * until there are enough nights.
 */
export function proposeNightHours(
	events: BabyEvent[],
	now: Ms
): { nightStartHour: number; nightEndHour: number } | null {
	const today = new Date(now).setHours(0, 0, 0, 0);
	const days = Array.from({ length: 14 }, (_, i) => addDays(today, -(i + 1)));
	const nights = regularity(events, days, now).filter(
		(n): n is { day: Ms; bedtime: number; morning: number } =>
			n.bedtime !== null && n.morning !== null
	);
	if (nights.length < MIN_NIGHTS) return null;
	// Minutes after 18:00, see regularity().
	const start = 18 + Math.round(median(nights.map((n) => n.bedtime)) / 60);
	const end = (18 + Math.round(median(nights.map((n) => n.morning)) / 60)) % 24;
	// The range the settings offer.
	return {
		nightStartHour: Math.min(23, Math.max(17, start)),
		nightEndHour: Math.min(10, Math.max(4, end))
	};
}
