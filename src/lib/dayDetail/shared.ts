// What the three parts of the day view share (see ../dayDetail.ts): the Fact and
// Story shapes, the input every part takes, and the small helpers for numbers,
// times and changes that the week and month view use too.
import { DAY, HOUR, MIN, addDays, atTime, dayShort, duration, startOfDay, time } from '../format';
import { numberFormatter, t } from '../i18n';
import type { BabyEvent, Ms } from '../types';

/** One row of "Now", or one number of a story card's band. */
export interface Fact {
	label: string;
	value: string;
	/** Quiet, after the value. */
	rest?: string;
	/** In a band: the change against the period before, as a trend mark under the number. */
	trend?: { dir: 'up' | 'down' | 'same'; amount: string; plain?: boolean };
}

export interface Story {
	title: string;
	/** Small, beside the title: what the card counts. */
	hint?: string;
	band: Fact[];
	lines: string[];
	/** Grey, under the lines. */
	note?: string;
}

export interface Base {
	events: BabyEvent[];
	/** Midnight of the day shown. */
	day: Ms;
	now: Ms;
	/** Age on the day shown. */
	ageDays: number;
	nightStartHour: number;
	nightEndHour: number;
}

export const median = (xs: number[]) => {
	const s = xs.toSorted((a, b) => a - b);
	const m = Math.floor(s.length / 2);
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
/** Linear quantile of a sorted list. */
export const quantile = (sorted: number[], q: number) => {
	const pos = (sorted.length - 1) * q;
	const lo = Math.floor(pos);
	const hi = Math.ceil(pos);
	return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};
const oneDecimal = numberFormatter({ maximumFractionDigits: 1, useGrouping: false });
/** To one decimal, in the language's own way: "2,5" / "2.5". */
export const fmt1 = (v: number) => oneDecimal.format(Math.round(v * 10) / 10);
/** A gap that holds a whole calendar day says the day was not logged. */
export const spansEmptyDay = (a: Ms, b: Ms) => addDays(startOfDay(a), 2) <= b;
export const isToday = (i: Base) => i.now >= i.day && i.now < addDays(i.day, 1);
/** `now`'s time of day on `day`. */
export const sameClock = (day: Ms, now: Ms) =>
	atTime(day, new Date(now).getHours(), new Date(now).getMinutes());
/**
 * What the day is held against: yesterday up to this time of day while today
 * runs (a whole yesterday would always look like more), the whole day before
 * for an earlier day.
 */
export const dayBefore = (i: Base) => {
	const from = addDays(i.day, -1);
	return isToday(i)
		? { from, to: sameClock(from, i.now), versus: t.dayDetail.versus.yesterdayNow }
		: { from, to: i.day, versus: t.dayDetail.versus.dayBefore };
};
export const dayEnd = (i: Base) => Math.min(i.now, addDays(i.day, 1));
export const inDay = (i: Base, t: Ms) => t >= i.day && t < dayEnd(i);

/** "17:27", "yesterday 21:10", "Sat 12/12 21:10". */
export function when(ms: Ms, now: Ms): string {
	return startOfDay(ms) === startOfDay(now) ? time(ms) : `${dayShort(ms, now)} ${time(ms)}`;
}

/** "13 min ago", "22 h ago", "3 days ago": no "73 h 00 min". */
export function ago(ms: Ms, now: Ms): string {
	const d = Math.max(0, now - ms);
	const words = t.dayDetail.ago;
	if (d < MIN) return words.now;
	if (d < 6 * HOUR) return words.span(duration(d));
	if (d < 2 * DAY) return words.hours(Math.round(d / HOUR));
	return words.days(Math.floor(d / DAY));
}

/** "22 h", "1 day 4 h", "3 days". */
export function longSpan(ms: Ms): string {
	const h = Math.round(ms / HOUR);
	if (h < 24) return `${h} h`;
	return t.dayDetail.longSpan(Math.floor(h / 24), h % 24);
}

/** "1 h 05 – 1 h 35 min", "35 – 50 min", "45 min – 1 h 20 min". */
export const range = (a: Ms, b: Ms) => {
	const sameUnit = a >= HOUR === b >= HOUR;
	const first = duration(a);
	const unit = ` ${t.format.min}`;
	return `${sameUnit && first.endsWith(unit) ? first.slice(0, -unit.length) : first} – ${duration(b)}`;
};
export const to5 = (ms: Ms) => Math.round(ms / (5 * MIN)) * 5 * MIN;

export const arrow = (cur: number, ref: number, format: (v: number) => string) => {
	const d = cur - ref;
	return format(Math.abs(d)) === format(0)
		? t.dayDetail.same
		: `${d > 0 ? '↑' : '↓'} ${format(Math.abs(d))}`;
};
