// Entry titles and detail lines (eventText.ts), the Journal filter
// (journalFilter.ts) and the CSV export (exportCsv.ts).
export const events = {
	/** The title of a doctor visit entry. */
	visit: 'Doctor visit',
	/** A timer that is still running: "ongoing · 1 h 05 min". */
	running: 'ongoing',
	/** A head circumference in a growth line: "head 38.5 cm". */
	head: (cm: string) => `head ${cm}`,
	/** A meal with a food the baby had for the first time. */
	newFood: 'new food',
	/** The Journal filter chips. */
	filters: {
		diaper: 'Diapers',
		tummy: 'Tummy',
		other: 'Other'
	},
	csv: {
		/** Between cells, as a spreadsheet in this language expects it. */
		separator: ',',
		columns: {
			type: 'type',
			start: 'start',
			end: 'end',
			detail: 'detail',
			note: 'note',
			by: 'logged by'
		},
		/** A diaper that was both, spelled out (the Journal shows an icon). */
		wetAndDirty: 'Wet and dirty',
		/** Who wrote an entry when that person is no longer in the family. */
		formerMember: 'removed member'
	}
};
