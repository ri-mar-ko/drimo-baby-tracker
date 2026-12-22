// The charts (components/charts): the day lanes on Journal, the night card and
// the sleep, regularity and weight charts on the Overview pages.
import { pluralEn } from '../grammar';

const ordinalRules = new Intl.PluralRules('en-US', { type: 'ordinal' });
const suffix = { one: 'st', two: 'nd', few: 'rd', other: 'th' } as Record<string, string>;
const nights = (n: number) => `${n} ${pluralEn(n, 'night', 'nights')}`;

export const charts = {
	dayLanes: {
		/** Under the day's three numbers; they double as the legend. */
		sleep: 'sleep',
		feeds: 'feeds',
		diapers: 'diapers',
		sleepAria: (at: string, length: string) => `Sleep ${at}, ${length}`,
		leftAria: (at: string) => `Feeding, left ${at}`,
		rightAria: (at: string) => `Feeding, right ${at}`,
		bottleAria: (at: string) => `Bottle ${at}`,
		wetAria: (at: string) => `Diaper ${at}: wet`,
		dirtyAria: (at: string) => `Diaper ${at}: dirty`,
		bothAria: (at: string) => `Diaper ${at}: wet and dirty`,
		emptyToday: 'Sleep, feeds and diapers will show here',
		emptyDay: 'No entries on this day'
	},
	night: {
		title: 'Night',
		none: 'No sleep logged for this night.',
		total: 'night sleep',
		fellAsleep: 'fell asleep',
		wakeUps: 'wake-ups',
		/** Awake between the sleeps, the length in bold. */
		awake: (length: string) => ({ before: 'awake ', bold: length, after: '' }),
		/** Under the chart, left: the time in bold. */
		fellAsleepAt: (at: string) => ({ before: 'fell asleep ', bold: at, after: '' }),
		longest: (length: string) => `longest ${length}`,
		stillAsleep: 'still asleep',
		/** Under the chart, right: the time in bold. */
		wokeUpAt: (at: string) => ({ before: 'woke up ', bold: at, after: '' }),
		/** The night against the baby’s own average of the last `n` nights. */
		similar: (n: number, average: string) =>
			`About the same as the baby’s average for the last ${nights(n)} (${average}).`,
		more: (diff: string, n: number, average: string) =>
			`${diff} more than the baby’s average for the last ${nights(n)} (${average}).`,
		less: (diff: string, n: number, average: string) =>
			`${diff} less than the baby’s average for the last ${nights(n)} (${average}).`
	},
	regularity: {
		title: 'Regularity',
		aria: 'Sleep regularity',
		bedtime: 'Bedtime',
		morning: 'Morning wake-up',
		/** The average time on a tile: "avg 20:15". */
		average: (at: string) => `avg ${at}`,
		note: 'In newborns, the daily rhythm settles around weeks 6–12. For now, it’s mostly just interesting to see.'
	},
	sleepPattern: {
		title: 'Sleep pattern',
		note: 'Each column is one day, midnight at the top. Darker background = night.'
	},
	weight: {
		/** The chart's name for screen readers when the page gives none. */
		label: 'Weight over time',
		empty: 'No measurements yet',
		/** A percentile line's tag at the right edge: "97th". */
		percentile: (p: number) => `${p}${suffix[ordinalRules.select(p)] ?? 'th'}`
	}
};
