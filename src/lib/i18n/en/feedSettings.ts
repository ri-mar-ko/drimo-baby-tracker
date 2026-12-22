// Feeding and waking: the feed limit card and the parents' own wake times.
// Times and gaps come in formatted ("3:00", "07:00", "19:00 – 07:00").
export const feedSettings = {
	limit: {
		title: 'Waking to feed',
		toggle: 'Wake to feed',
		hintRequired: 'until birth weight is confirmed, at most 3:00 h',
		hintOn: 'at the latest this long after a feed starts',
		hintOff: 'sleep is just a timer',
		day: 'By day',
		night: 'At night',
		/** Under a tile's number. */
		off: 'off',
		notYet: (set: string) => `for now, set to ${set}`,
		withinRange: '✓ within range',
		aboveRecommended: (recommended: string) => `above the recommended ${recommended}`,
		noWake: 'don’t wake',
		sameAsDay: 'same as day',
		noLimit: 'no limit',
		own: 'custom',
		editNight: 'Edit the baby’s night',
		nightDiffers: 'Different at night',
		nightSame: (gap: string) => `now ${gap} h by day and at night`,
		nightOwn: 'the night has its own gap',
		babyNight: 'Baby’s night',
		babyNightHint: 'night sleep, night limit',
		meaning: 'What this means',
		dayExample: (feed: string, latest: string) => `Feed at ${feed} → next by ${latest}`,
		nightExample: (feed: string, latest: string) => `Feed at ${feed}, asleep → next by ${latest}`,
		nightNoWake: 'Falls asleep at night → not woken',
		offNote:
			'No limit: no “at the latest”, no waking and no feed reminders. Sleep is just a timer.',
		footer:
			'The app suggests waking at the end of the last full sleep cycle before the limit. The gap is counted from the start of the last feed. The night gap applies to sleep that started at night. A guide, not medical advice; what your pediatrician said is what counts.',
		sheetDay: 'Max. gap by day',
		sheetNight: 'Max. gap at night',
		noLimitNoWake: 'No limit, don’t wake',
		recommendedNow: 'Recommended now:',
		atMost: (gap: string) => `at most ${gap} h`,
		/** `hours` is the night, "19:00 – 07:00". */
		nightNote: (hours: string) =>
			`Applies to sleep that started in the night hours (${hours}) and, while the baby is awake, to feeds started at night. Sleep that started during the day follows the day limit, even if it runs into the night.`,
		nightRequired:
			'Until birth weight is confirmed (and, for a low birth weight, the pediatrician agrees), the limit is at most 3 h by day and at night. It is lifted on day 14 at the earliest: the birth weight must be entered in Baby profile and a weigh-in in Growth must reach it. Then it is confirmed on Home.',
		nightLonger: 'A longer night gap is your choice, once agreed with your pediatrician.',
		firstStage:
			'Until the baby is back to birth weight, the limit stays at 3 h. Mayo Clinic mentions a 4 h maximum; discuss a longer gap with your pediatrician.',
		later:
			'Once the baby is back to birth weight, waking to feed is no longer a recommendation, just your choice. Talk it over with your pediatrician.',
		/** The night hours suggested from the entries, shown in bold. */
		proposal: (hours: string) => ({
			before: 'Over the last 14 days, the baby’s night has been ',
			bold: hours,
			after: '.'
		}),
		useProposal: 'Use',
		nightFrom: 'Night from',
		nightTo: 'Night until',
		hoursNote:
			'The hours of the baby’s night: they are shaded in the charts, sleep in them counts as night sleep, and the night feed gap applies. The dark theme follows them unless you set your own hours in Appearance.'
	},
	wake: {
		title: 'Your own wake times',
		lowBirthWeight: 'Low birth weight',
		napCap: 'Longest nap',
		morning: 'Morning wake-up',
		off: 'Off',
		offShort: 'Off',
		napCapHint: 'applies when waking to feed is off',
		morningHint: 'applies when the baby isn’t woken to feed at night',
		note: 'Optional, and only your own numbers: the sleep card then shows a wake window before this time. While the feed limit applies to the sleep, waking follows the limit and these numbers aren’t used. The app itself doesn’t recommend capping sleep.',
		released: 'Pediatrician said no waking',
		yes: 'Yes',
		no: 'No',
		releasedHint: 'birth weight under 2,500 g',
		lowNote:
			'With a birth weight under 2,500 g the limit stays at most 3 h by day and at night until the pediatrician lifts it.',
		releasedQuestion:
			'Has your pediatrician said the baby no longer needs waking to feed? Until then, the app keeps the limit at 3 h at most.',
		notYet: 'Not yet',
		yesReleased: 'Yes, they did',
		napCapNote:
			'The longest you want a nap to run. The sleep card shows a window at the end of the last full cycle before this time. Applies only when waking to feed is off; otherwise waking follows the limit.',
		morningNote:
			'The latest you want to start the day. The night sleep card shows a wake window before it. Applies only when the baby isn’t woken to feed at night (waking off, or the night set to “don’t wake”); otherwise waking follows the limit.'
	}
};
