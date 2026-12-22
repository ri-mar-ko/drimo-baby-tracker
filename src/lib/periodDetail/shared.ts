// What the three parts of the week and month view share (see ../periodDetail.ts):
// the input every part takes, the PeriodDetail they return, and small helpers.
import type { Fact, Story } from '../dayDetail/shared';
import type { Tile } from '../focusStats';
import { addDays, shortDate, weekdayShort } from '../format';
import { t } from '../i18n';
import type { BabyEvent, Ms } from '../types';

export interface Base {
	events: BabyEvent[];
	/** Midnights of the days of the period. */
	days: Ms[];
	/** The period before it, for "than last week". */
	prevDays: Ms[];
	now: Ms;
	/** Age on the period's last day (or today). */
	ageDays: number;
	nightStartHour: number;
	nightEndHour: number;
}

export interface PeriodDetail {
	/** "Usually": what the period says about a usual day, where the day view has "Now". */
	rows: Fact[];
	story: Story | null;
	tiles: Tile[];
	/** Sleep: the longest unbroken stretch of each night, one value a day (null without a night). */
	nightChart?: { hours: (number | null)[]; avgH: number; note: string; detail: string[] };
}

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** A week has 7 days; a month has 28 or more. */
export const isWeek = (i: Base) => i.days.length <= 7;
/** On a tile: "↑ 25 min vs. last week". */
export const versus = (i: Base, change: string) => t.periodDetail.versus(isWeek(i), change);
/** "Sat 12/12". */
export const dm = (d: Ms) => `${weekdayShort(d)} ${shortDate(d)}`;
/** A whole day that is over. */
export const over = (i: Base, d: Ms) => addDays(d, 1) <= i.now;
export const periodEnd = (i: Base) => Math.min(i.now, addDays(i.days.at(-1)!, 1));
/** A clock time from minutes after midnight, to five minutes. */
export const clock = (min: number) => {
	const m = (((Math.round(min / 5) * 5) % 1440) + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** A story or a "usually" needs at least this many nights or days behind it. */
export const MIN_NIGHTS = 3;
export const MIN_NAPS = 5;
