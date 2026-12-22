// The Journal: the add sheet, the day navigator and its calendar, and the list
// of the day's entries.
export const journal = {
	add: {
		/** The sheet with the entry type tiles. */
		title: 'Add',
		/** The sheet's title while an entry is edited: "Edit: Sleep". */
		editing: (type: string) => `Edit: ${type}`,
		/** Under a tile while its timer runs: "Running 08:42". */
		running: (time: string) => `Running ${time}`
	},
	calendar: {
		pickDay: 'Pick a day',
		pickWeek: 'Pick a week',
		pickMonth: 'Pick a month'
	},
	dateNav: {
		previous: 'Previous day',
		next: 'Next day',
		/** The label that opens the calendar, read aloud: the day, then what a tap does. */
		pick: (day: string) => `${day}, pick a day`,
		today: 'Today'
	},
	list: {
		order: 'Change order',
		newestFirst: 'Newest first',
		morningFirst: 'Earliest first',
		/** The chips that show one person's entries. */
		loggedBy: 'Logged by',
		everyone: 'Everyone',
		/** Nothing matches the filter: "Diapers: nothing today". */
		emptyFiltered: (filter: string, today: boolean) =>
			today ? `${filter}: nothing today` : `${filter}: nothing on this day`,
		showAll: 'Show all',
		emptyToday: 'Nothing yet today',
		/** A past day without entries: "Monday, 12/14: no entries". */
		emptyDay: (day: string) => `${day}: no entries`,
		hintToday: 'Add an entry with + below, or straight from Home.',
		hintPast: 'Add a past entry with + (Set time).'
	}
};
