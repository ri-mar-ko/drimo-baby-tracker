// The report for the doctor (report.ts): the shared plain text and the
// sentences the report page uses, and the topics of a share link (shares.ts).
import { pluralEn } from '../grammar';

export const report = {
	/** Weight change: per week from a week apart, else as measured. */
	gainPerWeek: (gain: string) => `${gain}/week`,
	gainOverDays: (gain: string, days: number) =>
		`${gain} in ${days} ${pluralEn(days, 'day', 'days')}`,
	/** An average, with the lowest and highest day when they differ: "avg 8.3 (7–10)". */
	average: (avg: string) => `avg ${avg}`,
	averageRange: (avg: string, min: string, max: string) =>
		`avg ${avg} (${/\s/.test(min + max) ? `${min} – ${max}` : `${min}–${max}`})`,
	/** Vitamin D: on how many of the report's days. */
	vitaminDDays: (days: number, of: number) => `${days} of ${of} ${pluralEn(of, 'day', 'days')}`,
	vitaminDNone: 'none logged',
	basis: {
		empty: 'No entries for this period.',
		onlyToday: (until: string) => `Only today so far (until ${until}).`,
		averages: (days: number, until: string) =>
			`Averages from ${days} full ${pluralEn(days, 'day', 'days')} with entries; today (until ${until}) is only in the table.`
	},
	/** Pumping in the range: "3×, 180 ml in total". */
	pump: (count: number, ml: number) => `${count}×, ${ml} ml in total`,
	/** The plain text for sharing. Headings are in capitals, as plain text has no bold. */
	text: {
		title: (name: string) => `Report for the doctor: ${name}`,
		born: (date: string, age: string) => `Born ${date}, age ${age}`,
		period: (range: string, days: string, created: string) =>
			`Period ${range} (${days}), created ${created}`,
		feedHeading: 'FEEDING',
		feedsPerDay: 'Feeds a day',
		breastPerDay: 'Nursing a day',
		bottlePerDay: 'Bottle a day',
		pump: 'Pumping (not a feed)',
		avgGap: 'Average gap',
		longestGap: 'Longest gap',
		noEntries: 'No entries',
		sleepHeading: 'SLEEP',
		sleepPerDay: 'Total per 24 h',
		nightDay: 'Night / day',
		longestSleep: 'Longest stretch',
		/** The longest sleep: its length, when it began, and whether it still runs. */
		longestSleepValue: (span: string, start: string, running: boolean) =>
			`${span} (${start}${running ? ', ongoing' : ''})`,
		diaperHeading: 'DIAPERS',
		wetPerDay: 'Wet a day',
		dirtyPerDay: 'Dirty a day',
		stoolColor: 'Stool color',
		growthHeading: 'GROWTH',
		latestWeight: 'Latest weight',
		gain: 'Gain',
		gainSince: (gain: string, since: string) => `${gain}/week (since ${since})`,
		birthWeight: 'Birth weight',
		length: 'Length',
		head: 'Head circumference',
		measured: (at: string) => `Measured ${at}`,
		noMeasurements: 'No measurements',
		tempHeading: 'TEMPERATURE',
		vitaminMedsHeading: 'VITAMIN D AND MEDICINE',
		notesHeading: 'NOTES',
		daysHeading: 'BY DAY (feeds | sleep h | wet | dirty)',
		dayEmpty: 'no entries'
	},
	/** What a share link can include. */
	topics: {
		diaper: 'Diapers',
		notes: 'Notes, temperature, medicine'
	}
};
