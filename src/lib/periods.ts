import { dateFormatter, t } from './i18n';
import { addDays, isoDate, startOfDay, startOfWeek } from './format';
import type { EventType, Ms } from './types';

export type Period = 'day' | 'week' | 'month';

// Labels are getters: the text is read when shown, in the language of that moment.
export const periods: { value: Period; readonly label: string }[] = [
	{
		value: 'day',
		get label() {
			return t.periods.day;
		}
	},
	{
		value: 'week',
		get label() {
			return t.periods.week;
		}
	},
	{
		value: 'month',
		get label() {
			return t.periods.month;
		}
	}
];

export function periodStart(p: Period, anchor: Ms): Ms {
	if (p === 'day') return startOfDay(anchor);
	if (p === 'week') return startOfWeek(anchor);
	const d = new Date(startOfDay(anchor));
	d.setDate(1);
	return d.getTime();
}

export function periodRange(p: Period, anchor: Ms): { from: Ms; to: Ms; days: Ms[] } {
	const from = periodStart(p, anchor);
	let to: Ms;
	if (p === 'day') to = addDays(from, 1);
	else if (p === 'week') to = addDays(from, 7);
	else {
		const d = new Date(from);
		d.setMonth(d.getMonth() + 1);
		to = d.getTime();
	}
	const days: Ms[] = [];
	for (let d = from; d < to; d = addDays(d, 1)) days.push(d);
	return { from, to, days };
}

export function shiftPeriod(p: Period, anchor: Ms, dir: -1 | 1): Ms {
	const from = periodStart(p, anchor);
	if (p === 'day') return addDays(from, dir);
	if (p === 'week') return addDays(from, 7 * dir);
	const d = new Date(from);
	d.setMonth(d.getMonth() + dir);
	return d.getTime();
}

const dm = dateFormatter({ day: 'numeric', month: 'numeric' });
const dmy = dateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric' });
const wd = dateFormatter({ weekday: 'long', day: 'numeric', month: 'numeric' });
const my = dateFormatter({ month: 'long', year: 'numeric' });

export function periodLabel(p: Period, anchor: Ms): string {
	const { from, to } = periodRange(p, anchor);
	if (p === 'day')
		return startOfDay(Date.now()) === from ? t.format.todayIs(dm.format(from)) : wd.format(from);
	if (p === 'week')
		// addDays, not to - 24 h: the week with the spring clock change is 167 h long.
		return `${dm.format(from)} – ${dmy.format(addDays(to, -1))}`;
	return my.format(from);
}

/** The types with an Overview page, and their address: /overview/sleep. */
export const focusTypes = [
	{
		slug: 'sleep',
		type: 'sleep',
		get title() {
			return t.types.sleep;
		},
		tint: 'bg-sleep-soft'
	},
	{
		slug: 'feeding',
		type: 'feed',
		get title() {
			return t.types.feed;
		},
		tint: 'bg-feed-soft'
	},
	{
		slug: 'diapers',
		type: 'diaper',
		get title() {
			return t.periods.diapers;
		},
		tint: 'bg-diaper-soft'
	},
	{
		slug: 'tummy-time',
		type: 'tummy',
		get title() {
			return t.types.tummy;
		},
		tint: 'bg-tummy-soft'
	}
] as const satisfies { slug: string; type: EventType; title: string; tint: string }[];

export type FocusType = (typeof focusTypes)[number]['type'];

export const slugFor = (type: FocusType) => focusTypes.find((f) => f.type === type)!.slug;

export function focusQuery(p: Period, anchor: Ms): string {
	return `?period=${p}&date=${isoDate(anchor)}`;
}

/**
 * Where a time sits on the clock face of `day`, 0 at midnight and 1 at the next
 * one, by the clock and not by elapsed time: on a day with a clock change 06:00
 * still sits at 1/4, so a chart drawn with this lines up with its hour axis.
 * Times before the day give 0, times after it give 1.
 */
export function dayFraction(day: Ms, ms: Ms): number {
	if (ms <= day) return 0;
	if (ms >= addDays(day, 1)) return 1;
	const d = new Date(ms);
	return (
		(d.getHours() * 3_600_000 +
			d.getMinutes() * 60_000 +
			d.getSeconds() * 1000 +
			d.getMilliseconds()) /
		86_400_000
	);
}
