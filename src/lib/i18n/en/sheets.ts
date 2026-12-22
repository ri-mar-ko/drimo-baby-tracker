// The panes of the add-entry sheet (components/sheets): diaper, feeding, sleep,
// tummy time, meal, medicine, doctor visit and the optional types.

export const sheets = {
	/** The time picker's label on an entry of one moment. */
	when: 'When',
	/** The measurement rows (optional types, doctor visit). */
	measure: {
		weight: 'Weight',
		length: 'Length',
		head: 'Head circumference',
		optional: 'optional'
	},
	diaper: {
		pale: 'Pale or white stool can be a reason to call your pediatrician.',
		blood: 'Blood in the stool can be a reason to call your pediatrician.',
		meconiumLate:
			'Meconium usually comes only in the first days. Black stool later can be a reason to call your pediatrician.',
		oneTap: 'One tap saves the entry. If it was earlier, pick the time first.'
	},
	extra: {
		feverUnder3Months:
			'Under 3 months, 38 °C or more is a reason to call the doctor or emergency services right away.',
		fever: 'Fever. If you’re worried, call your pediatrician.',
		notePlaceholder: 'E.g. pediatrician: all fine'
	},
	feed: {
		less: '10 ml less',
		more: '10 ml more',
		/** After the running total: "· since 14:05". */
		since: (at: string) => `since ${at}`,
		tapSide: 'Tap a side to start the timer. Tap the other side to switch.',
		pumpSide: 'Side (optional)',
		pumpNote: 'Pumping doesn’t count as a feed and doesn’t move the limit.'
	},
	meal: {
		foods: 'Foods',
		foodsPlaceholder: 'e.g. carrot, potato',
		newFood: 'New food',
		firstTime: 'first time',
		reaction: 'Reaction',
		reactionPlaceholder: 'optional, e.g. rash around the mouth',
		note: 'Just for keeping track, with no amounts or targets. Talk to your pediatrician about what to offer and when; for swelling, trouble breathing or repeated vomiting after a meal, call a doctor right away.'
	},
	medicine: {
		name: 'Name',
		namePlaceholder: 'Medicine name',
		dose: 'Dose',
		dosePlaceholder: 'optional, e.g. 2.5 ml',
		note: 'Just for keeping track. Always follow your doctor or the package insert for the medicine and the dose.'
	},
	tummy: {
		mobile:
			'The baby already rolls over or crawls: there is no daily target; floor play is just logged.',
		/** The age's guide (from tables.ts) in bold. */
		ageHint: (hint: string) => ({
			before: 'Recommended for the age: ',
			bold: hint,
			after: ', always awake and supervised.'
		}),
		mobileToggle: 'Already rolls over or crawls',
		noTarget: 'no daily target'
	},
	visit: {
		notePlaceholder: 'What the doctor said, what to watch, when to come back',
		/** Typed with a comma or a point: the number was meant in kilograms. */
		weightSavedAs: (grams: number) => `The weight will be saved as ${grams} g.`,
		alsoGrowth: 'Weight and length are also added to Growth.'
	}
};
