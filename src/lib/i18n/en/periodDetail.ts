// The week and month view of the Sleep, Feeding and Diapers Overview
// (periodDetail.ts). `week` false is a month. `change` is an arrow with its
// amount ("↑ 25 min"); `day` is a short weekday and date ("Sat 12/12").
import { pluralEn } from '../grammar';

const last = (week: boolean) => (week ? 'last week' : 'last month');
const limitWords = (own: boolean, value: string) =>
	`${own ? 'your limit' : 'the limit'}${value ? ` of ${value}` : ''}`;

export const periodDetail = {
	/** A tile's change against the period before. */
	versus: (week: boolean, change: string) => `${change} vs. ${last(week)}`,
	xOfY: (x: number, y: number) => `${x} of ${y}`,
	sleep: {
		title: 'Nights',
		hint: (nights: number) => `average of ${nights} nights`,
		nightSleep: 'night sleep',
		longestStretch: 'longest stretch',
		wakeUps: 'wake-ups',
		arrows: (week: boolean) => `Arrows: vs. ${last(week)}.`,
		chartNote: ({ avg, max, day }: { avg: string; max: string; day: string }) =>
			`average ${avg} · at most ${max} (night before ${day})`,
		chartLongest: (dur: string) => `longest stretch ${dur}`,
		noNight: 'no night logged',
		naps: 'Naps',
		napsADay: (dur: string) => `avg ${dur} total a day`,
		napLength: 'Nap length',
		fromTo: (from: string, to: string) => `from ${from} to ${to}`,
		bedtime: 'Bedtime',
		morning: 'Morning wake-up',
		awakeBefore: 'Awake before sleep'
	},
	feed: {
		longestNightGap: (dur: string, day: string) =>
			`Longest night gap: ${dur} (night before ${day}).`,
		nightSimilar: (week: boolean) => `About as many night feeds as ${last(week)}.`,
		/** `amount` is the formatted `n` ("1.5"). */
		nightChange: ({ amount, n, fewer, week }: NightChange) =>
			`${amount} ${fewer ? 'fewer' : 'more'} night ${pluralEn(n, 'feed', 'feeds')} on average than ${last(week)}.`,
		allWithin: (own: boolean, value: string) => `All gaps were within ${limitWords(own, value)}.`,
		over: ({ late, of, own, value }: { late: number; of: number; own: boolean; value: string }) =>
			`${late} of ${of} ${pluralEn(of, 'gap', 'gaps')} ${late === 1 ? 'was' : 'were'} over ${limitWords(own, value)}.`,
		hint: (from: string, to: string) => `averages · night ${from} – ${to}`,
		nursingADay: 'Nursing a day',
		/** The tile of the average: the label says it in English, the value in Slovak. */
		nursingAverage: { label: 'Avg. nursing a day', value: (duration: string) => duration },
		bottleADay: 'Bottle a day',
		bottleEach: (ml: string) => `avg ${ml} each`,
		longestWhen: (dur: string, when: string) => `longest ${dur} · ${when}`,
		sidesADay: (left: string, right: string) => `L ${left} · R ${right} a day`,
		pumpNote: 'for the period, not a feed',
		nightPause: 'Longest night gap'
	},
	diaper: {
		title: 'Wet and dirty',
		hint: (days: number) => `from ${days} logged days`,
		longestWithout: 'longest without poop',
		daysWithMin: (min: number) => `days with ${min}+ wet`,
		daysWithEnough: 'days with enough wet',
		daysWithPoop: 'days with poop',
		/** `days` lists the days with their count: "Sat 12/12 (4), Sun 12/13 (5)". */
		under: ({ min, days, more }: { min: number | null; days: string; more: number }) =>
			`${min ? `Fewer than ${min} wet` : 'Under the wet minimum'}: ${days}${more > 0 ? ` and ${more} more ${pluralEn(more, 'day', 'days')}` : ''}.`,
		/** A pale or red stool; `color` is the color's name in t.diaper.colors. */
		flagged: ({ color, key, day, time }: Flagged) =>
			`${key === 'red' ? 'Blood in stool' : `${color} stool`} ${day} ${time}`,
		flaggedLine: (items: string[]) => `${items.join(', ')}.`,
		wetADay: 'Wet a day',
		dirtyADay: 'Dirty a day',
		diapersADay: 'Diapers a day',
		inPeriod: (n: number) => `${n} total in the period`
	}
};

export interface NightChange {
	amount: string;
	n: number;
	fewer: boolean;
	week: boolean;
}
export interface Flagged {
	color: string;
	key: string;
	day: string;
	time: string;
}
