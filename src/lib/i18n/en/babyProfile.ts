// The Baby profile page (BabyProfile.svelte), its photo sheet (AvatarSheet.svelte)
// and its edit sheets. Weights come formatted, without the unit.

export const babyProfile = {
	photo: 'Photo',
	name: 'Name',
	birthDate: 'Date of birth',
	sex: 'Sex',
	feeding: 'Feeding',
	birthWeight: 'Birth weight',
	lastWeight: 'Last weight',
	/** A row's value when nothing is set yet, or to replace what is. */
	add: 'add',
	change: 'change',
	set: 'add',
	sexHint: 'for WHO growth percentiles',
	/** The hint under the last weight. */
	weight: {
		none: 'not weighed yet',
		noBirthWeight: 'enter birth weight',
		above: (grams: string) => `✓ ${grams} g above birth weight`,
		below: (grams: string) => `${grams} g below birth weight`
	},
	futureBirthDate: 'The date of birth can’t be in the future',
	sexes: {
		m: 'Boy',
		f: 'Girl'
	},
	feedings: {
		breast: 'Breast milk',
		formula: 'Formula',
		mixed: 'Both'
	},
	stage: {
		title: 'What it means now',
		/** "Stage 2 of 8 · Back to birth weight" */
		ofAll: (n: number, of: number, name: string) => `Stage ${n} of ${of} · ${name}`,
		fullPlan: 'Full plan to age 2'
	},
	sheet: {
		namePlaceholder: 'Type a name',
		birthWeightLabel: 'Birth weight in grams',
		nameNote: 'Shown in the app and in the report for the doctor.',
		nameMissing: 'Type a name.',
		gramsExample: 'In grams, e.g. 3450.',
		emptyClears: 'An empty field clears the birth weight.',
		optional: 'Optional, in grams.',
		sexNote: 'The WHO growth curves are separate for boys and for girls.',
		feedingNote: 'You can change it any time. Nursing and bottle can always both be logged.'
	},
	avatar: {
		preparing: 'Preparing…',
		chooseOther: 'Choose another photo',
		choose: 'Choose a photo',
		failed: 'Couldn’t open this photo. Try another one.',
		orPicture: 'Or a picture',
		initial: 'Initial',
		remove: 'Remove'
	}
};
