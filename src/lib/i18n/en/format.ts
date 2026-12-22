// Words used by the date, duration and age formatters in format.ts.
import { pluralEn } from '../grammar';

export const format = {
	today: 'today',
	yesterday: 'yesterday',
	/** "Today, Thursday 12/17" */
	todayIs: (day: string) => `Today, ${day}`,
	yesterdayWas: (day: string) => `Yesterday, ${day}`,
	h: 'h',
	min: 'min',
	s: 's',
	/** The unit alone, for a count shown beside it: "3" + "days". */
	dayUnit: (n: number) => pluralEn(n, 'day', 'days'),
	weekUnit: (n: number) => pluralEn(n, 'week', 'weeks'),
	monthUnit: (n: number) => pluralEn(n, 'month', 'months'),
	/** Counted from 1, as parents say it: the birth day is "Day 1". */
	dayNth: (n: number) => `Day ${n}`,
	weekNth: (n: number) => `Week ${n}`,
	monthNth: (n: number) => `Month ${n}`
};
