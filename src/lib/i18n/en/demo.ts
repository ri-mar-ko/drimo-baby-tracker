// The demo data (mock.ts): the two family members, the names of the sample
// babies, the medicine and the note in the entries, and the sample families
// offered in Data and export.
export const demo = {
	dad: { name: 'Dad', initial: 'D' },
	mom: { name: 'Mom', initial: 'M' },
	/** The newborn of the main demo. */
	newbornName: 'Adam',
	/** The 7-month-old. */
	olderName: 'Emma',
	/** The empty family, before a name is given. */
	placeholderName: 'Baby',
	medicine: { name: 'Gas drops', dose: '1 dose' },
	feedNote: 'Latched on well, content.',
	/** The sample families. */
	kinds: {
		newborn: 'Newborn',
		older: '7 months',
		empty: 'Empty'
	}
};
