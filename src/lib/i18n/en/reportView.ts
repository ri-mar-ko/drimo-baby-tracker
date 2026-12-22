// The report page and a shared report link (ReportView.svelte): the baby's card,
// one card per topic and the table by day. Row labels the plain text also uses
// come from `report.text`.

/** A range: an en dash, spaced when a value has spaces in it ("7–10", "1 h 05 min – 2 h"). */
const span = (from: string, to: string) =>
	/\s/.test(from + to) ? `${from} – ${to}` : `${from}–${to}`;

export const reportView = {
	birthDate: 'Date of birth',
	age: 'Age',
	period: 'Period',
	/** Under the baby's card, before the basis of the averages. */
	created: (date: string, time: string) => `Created ${date} at ${time}.`,
	nothing: {
		title: 'Nothing to sum up yet',
		body: 'After a few days of logging feeds, sleep and diapers, you’ll find averages for the last 7 or 14 days here, plus measurements, temperatures and medicine. Before a checkup, save the report as a PDF or send it to your pediatrician.'
	},
	noEntries: 'No entries in this period',
	/** The lowest and highest day of a row, or this when they are the same. */
	range: span,
	sameEveryDay: 'same every day',
	feed: {
		gapFrom: 'start to start',
		notAFeed: 'not a feed',
		topUp: 'A top-up within an hour of the start counts as the same feed.'
	},
	sleep: {
		night: 'At night',
		day: 'During the day',
		/** When the longest stretch began, and whether it still runs. */
		longestFrom: (start: string, running: boolean) => `from ${start}${running ? ', ongoing' : ''}`
	},
	diaper: {
		title: 'Diapers',
		flaggedOnHome: 'The app also shows the outlined colors on Home.'
	},
	growth: {
		gainPerWeek: (gain: string) => `${gain} / week`,
		gainSince: (date: string) => `since the weigh-in on ${date}`,
		noMeasurement: 'No measurements yet',
		inPeriod: 'Measurements in this period',
		head: (value: string) => `head ${value}`
	},
	temp: {
		none: 'Not measured in this period'
	},
	vitaminMeds: 'Vitamin D and medicine',
	notes: {
		title: 'Notes',
		none: 'No notes'
	},
	days: {
		title: 'By day',
		day: 'Day',
		feeds: 'Feeds',
		sleepHours: 'Sleep h',
		wet: 'Wet',
		dirty: 'Dirty',
		/** Under the table: the starred day is today, up to now. */
		todayUntil: (time: string) => `today until ${time}`
	}
};
