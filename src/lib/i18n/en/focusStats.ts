// The hero and tiles of the Overview for one type (focusStats.ts). Words the
// day and period views share are in dayDetail and periodDetail. `change` is an
// arrow with its amount ("↑ 25 min", "→ same"); `partial` is a week or month
// with no whole day logged yet, so the numbers are today's so far.
import { pluralEn } from '../grammar';

export const focusStats = {
	same: '→ same',
	/** The hero's comparisons. */
	versus: {
		yesterdayByNow: (change: string) => `${change} vs. yesterday by this hour`,
		dayBefore: (change: string) => `${change} vs. the day before`,
		lastWeek: (change: string) => `${change} vs. last week`,
		lastMonth: (change: string) => `${change} vs. last month`,
		avg7Days: (change: string) => `${change} vs. 7-day average`,
		avg4Weeks: (change: string) => `${change} vs. 4-week average`,
		avg3Months: (change: string) => `${change} vs. 3-month average`
	},
	perDay: (partial: boolean) => (partial ? 'today' : 'a day'),
	avgPerDay: (avg: string, partial: boolean) => `avg ${avg} ${partial ? 'today' : 'a day'}`,
	/** "Sat, 12/12 from 21:10"; `day` is "" on a day view. */
	fromAt: (day: string, time: string) => `${day ? `${day} ` : ''}from ${time}`,
	sleep: {
		atNight: 'At night',
		byDay: (dur: string) => `by day ${dur}`,
		longestStretch: 'Longest stretch',
		count: 'Sleeps',
		avgLength: 'Avg. length',
		perSleep: 'per sleep',
		betweenSleeps: 'between sleeps',
		heroSub: (partial: boolean) => (partial ? 'sleep today so far' : 'sleep a day')
	},
	feed: {
		longestGap: 'Longest gap',
		nursingToday: 'Nursing today',
		nursingLength: 'nursing length',
		inPeriod: 'in the period',
		heroSub: (partial: boolean) => (partial ? 'feeds today so far' : 'feeds a day')
	},
	diaper: {
		minADay: (n: number) => `minimum ${n} a day`,
		fewerLater: 'usually fewer after week 6',
		total: 'Diapers total',
		daysUnder: 'Days under minimum',
		fewerWet: 'fewer wet than the minimum',
		/** A day view: that day's count. */
		heroSubDay: (n: number) => `${n} ${pluralEn(n, 'diaper', 'diapers')} for the day`,
		heroSub: (partial: boolean) => (partial ? 'wet · dirty today so far' : 'wet · dirty a day'),
		wet: (change: string) => `wet ${change}`,
		dirty: (change: string) => `dirty ${change}`
	},
	tummy: {
		count: 'Sessions',
		avgSession: 'Avg. session',
		longestSession: 'Longest session',
		target: 'Target for age',
		targetSub: 'a day, in short sessions',
		daysMet: 'Days target met',
		/** `target` in minutes, null once the baby rolls or crawls. */
		heroSub: (partial: boolean, target: number | null) =>
			`${partial ? 'today so far' : 'a day'}${target === null ? '' : ` · target ${target} min`}`
	}
};
