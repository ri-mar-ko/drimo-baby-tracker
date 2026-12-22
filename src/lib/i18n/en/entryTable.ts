// The table of all entries of one type on an Overview page (EntryTable.svelte).

export const entryTable = {
	title: 'All entries',
	empty: 'Nothing in this period.',
	/** Column headings; `fromTo` is a time range, `time` a single time. */
	columns: {
		date: 'Date',
		fromTo: 'Time',
		length: 'Length',
		sides: 'Sides',
		time: 'Time',
		kind: 'Type'
	},
	/** The end of a range that is still running. */
	now: 'now'
};
