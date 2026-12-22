import { dateFormatter, t } from './i18n';
import type { Ms } from './types';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

const timeFmt = dateFormatter({ hour: '2-digit', minute: '2-digit' });
const dayFmt = dateFormatter({ weekday: 'long', day: 'numeric', month: 'numeric' });
const monthFmt = dateFormatter({ month: 'long', year: 'numeric' });
const weekdayShortFmt = dateFormatter({ weekday: 'short' });
const shortDateFmt = dateFormatter({ day: 'numeric', month: 'numeric' });

/** "14:05", on the 24-hour clock. */
export const time = (ms: Ms) => timeFmt.format(ms);
/** The weekday in full with the date: "Thursday, 12/17". */
export const dayLabel = (ms: Ms) => dayFmt.format(ms);
export const monthLabel = (ms: Ms) => monthFmt.format(ms);
/** A whole hour as a clock time: 7 → "07:00". */
export const clockHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export const weekdayShort = (ms: Ms) => weekdayShortFmt.format(ms).replace('.', '');
/** Day and month in numbers: "12/17" · "17. 12." */
export const shortDate = (ms: Ms) => shortDateFmt.format(ms);

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Whole minutes between two times as the clock shows them, so a duration
 * matches the range next to it: 14:05:50 → 14:12:10 reads "14:05–14:12" and 7 min.
 */
export function spanMin(start: Ms, end: Ms): number {
	return Math.max(0, Math.floor(end / MIN) - Math.floor(start / MIN));
}

/** "1 h 05 min", "12 min", "45 s" */
export function duration(ms: number, { seconds = false } = {}): string {
	const totalSec = Math.max(0, Math.round(ms / 1000));
	const h = Math.floor(totalSec / 3600);
	const m = Math.floor((totalSec % 3600) / 60);
	const s = totalSec % 60;
	if (h > 0) return `${h} ${t.format.h} ${String(m).padStart(2, '0')} ${t.format.min}`;
	if (seconds && m < 1) return `${s} ${t.format.s}`;
	return `${m} ${t.format.min}`;
}

/** Stopwatch style: "1:05:09" / "08:42" */
export function clock(ms: number): string {
	const totalSec = Math.max(0, Math.floor(ms / 1000));
	const h = Math.floor(totalSec / 3600);
	const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
	const s = String(totalSec % 60).padStart(2, '0');
	return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

export function startOfDay(ms: Ms): Ms {
	const d = new Date(ms);
	d.setHours(0, 0, 0, 0);
	return d.getTime();
}

export function addDays(ms: Ms, n: number): Ms {
	const d = new Date(ms);
	d.setDate(d.getDate() + n);
	return d.getTime();
}

/** Monday-based week start. */
export function startOfWeek(ms: Ms): Ms {
	const d = new Date(startOfDay(ms));
	const dow = (d.getDay() + 6) % 7;
	d.setDate(d.getDate() - dow);
	return d.getTime();
}

export function ageDays(birthDate: string, now: Ms): number {
	const [y, m, d] = birthDate.split('-').map(Number);
	const birth = new Date(y, m - 1, d).getTime();
	// Round, not floor: a day with a clock change is 23 or 25 h long.
	return Math.round((startOfDay(now) - birth) / DAY);
}

const dayPart = (n: number) => ({ n, unit: t.format.dayUnit(n) });
const weekPart = (n: number) => ({ n, unit: t.format.weekUnit(n) });
const monthPart = (n: number) => ({ n, unit: t.format.monthUnit(n) });

/** Age in up to two units, largest first: days, then weeks + days, then months + weeks. */
export function ageParts(days: number): { n: number; unit: string }[] {
	if (days < 14) return [dayPart(days)];
	if (days < 63) {
		const rest = days % 7;
		return [weekPart(Math.floor(days / 7)), ...(rest ? [dayPart(rest)] : [])];
	}
	const mo = Math.floor(days / 30.44);
	const rest = Math.floor((days - mo * 30.44) / 7);
	return [monthPart(mo), ...(rest ? [weekPart(rest)] : [])];
}

export function ageLabel(days: number): string {
	return ageParts(days)
		.map((p) => `${p.n} ${p.unit}`)
		.join(' ');
}

/**
 * Age counted from 1, as parents say it: the birth day is "Day 1" of "Week 1".
 * Days alone for two weeks, then day and week, then week and month.
 */
export function ageOrdinal(days: number): string {
	const d = Math.max(0, days);
	const day = t.format.dayNth(d + 1);
	const week = t.format.weekNth(Math.floor(d / 7) + 1);
	if (d < 14) return day;
	if (d < 63) return `${day} · ${week}`;
	return `${week} · ${t.format.monthNth(Math.floor(d / 30.44) + 1)}`;
}

/** Same calendar day as `day`, at hh:mm. */
export function atTime(day: Ms, h: number, m: number): Ms {
	const d = new Date(day);
	d.setHours(h, m, 0, 0);
	return d.getTime();
}

export function startOfMonth(ms: Ms): Ms {
	const d = new Date(startOfDay(ms));
	d.setDate(1);
	return d.getTime();
}

export function addMonths(ms: Ms, n: number): Ms {
	const d = new Date(ms);
	d.setMonth(d.getMonth() + n);
	return d.getTime();
}

export function firstFullHourAfter(ms: Ms): Ms {
	const d = new Date(ms);
	d.setMinutes(0, 0, 0);
	return d.getTime() + HOUR;
}

export function isoDate(ms: Ms): string {
	const d = new Date(ms);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "" for today, "yesterday", otherwise the date ("10/25"). */
export function dayHint(ms: Ms, now: Ms = Date.now()): string {
	const d = startOfDay(ms);
	const today = startOfDay(now);
	if (d === today) return '';
	if (d === addDays(today, -1)) return t.format.yesterday;
	return shortDate(ms);
}

/** "Today, Thursday, 12/17", "Yesterday, Wednesday, 12/16", otherwise "Tuesday, 12/15". */
export function dayTitle(ms: Ms, now: Ms = Date.now()): string {
	const d = startOfDay(ms);
	const today = startOfDay(now);
	const label = dayLabel(d);
	if (d === today) return t.format.todayIs(label);
	if (d === addDays(today, -1)) return t.format.yesterdayWas(label);
	return capitalized(label);
}

/** "today", "yesterday", otherwise the weekday and date ("Tue 12/15"). */
export function dayShort(ms: Ms, now: Ms = Date.now()): string {
	const d = startOfDay(ms);
	const today = startOfDay(now);
	if (d === today) return t.format.today;
	if (d === addDays(today, -1)) return t.format.yesterday;
	return `${weekdayShort(ms)} ${shortDate(ms)}`;
}

/**
 * The same clock time on another day, for moving an entry between days. On a
 * day with a clock change the hour that doesn't exist lands an hour later.
 */
export function onDay(day: Ms, ms: Ms): Ms {
	const t = new Date(ms);
	return atTime(day, t.getHours(), t.getMinutes());
}

/**
 * A weight as typed, in grams: "3450" stays, "3,45" or "3.45" was meant in
 * kilograms (no baby weighs under 30 g). Nothing usable: undefined.
 */
export function gramsTyped(text: string | number | undefined | null): number | undefined {
	const n = Number(
		String(text ?? '')
			.replace(/\s/g, '')
			.replace(',', '.')
	);
	if (!Number.isFinite(n) || n <= 0) return undefined;
	return Math.round(n < 30 ? n * 1000 : n);
}

/** A length in cm as typed, with a decimal comma or point. Nothing usable: undefined. */
export function cmTyped(text: string | number | undefined | null): number | undefined {
	const n = Number(
		String(text ?? '')
			.replace(/\s/g, '')
			.replace(',', '.')
	);
	return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : undefined;
}

/**
 * The day navigator's label: today in full ("Today, Thursday, 12/17"); another
 * day short ("Yesterday, Wed 12/16", "Mon 12/14"), so it fits beside the
 * "today" button at 360 px.
 */
export function dayNavLabel(ms: Ms, now: Ms = Date.now()): string {
	const d = startOfDay(ms);
	const today = startOfDay(now);
	if (d === today) return dayTitle(d, now);
	const short = `${weekdayShort(d)} ${shortDate(d)}`;
	if (d === addDays(today, -1)) return t.format.yesterdayWas(short);
	return capitalized(short);
}

/**
 * Age by the calendar, as parents count months: whole months since the birth
 * date and the days since the last "monthday" (born on the 20th, on 18 December
 * that is 1 month and 28 days).
 */
export function ageCalendar(birthDate: string, now: Ms): { months: number; days: number } {
	const [y, m, d] = birthDate.split('-').map(Number);
	const t = new Date(now);
	let months = (t.getFullYear() - y) * 12 + (t.getMonth() - (m - 1));
	// The monthday this month, or the month's last day when it has no such date.
	const monthday = (offset: number) => {
		const first = new Date(y, m - 1 + offset, 1);
		const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
		return new Date(first.getFullYear(), first.getMonth(), Math.min(d, last)).getTime();
	};
	if (monthday(months) > startOfDay(now)) months -= 1;
	if (months < 0) return { months: 0, days: 0 };
	const days = Math.round((startOfDay(now) - monthday(months)) / DAY);
	return { months, days };
}
