// Help and about. One paragraph, one key. Inside a paragraph **text** is shown
// in bold and [text] is a link; the page supplies the links' addresses in order.
export const help = {
	titles: {
		howItWorks: 'How it works',
		whenToWake: 'When to wake',
		sharing: 'Sharing with a partner',
		notifications: 'Notifications',
		install: 'Install as an app',
		offline: 'Offline',
		sources: 'Sources',
		privacy: 'Privacy'
	},
	howItWorks: {
		home: '**Home** shows what is happening now and has quick actions: ▶ starts sleep or nursing, a diaper is one tap, everything else is under **+**. Tap a row to open its overview.',
		journal:
			'**Journal** has every entry, day by day. Tap an entry to edit or delete it; filter it with the button beside the title.',
		profile:
			'**Profile** (the third tab at the bottom) has growth, the report for the doctor, settings, family and this page.',
		swipe: 'Swipe left or right to go to another day.'
	},
	whenToWake: {
		cycles:
			'Sleep comes in cycles, about 55–65 min for a baby, depending on age. At the end of a cycle sleep is lighter and waking is gentler.',
		/** One link: the Feeding and waking settings. */
		limit:
			'**Feed limit** is the start of the last feed plus the max. gap set in [Feeding and waking]. A top-up within an hour of the start belongs to the same feed, so it does not move the limit.',
		when: '**When to wake**: the end of the last full cycle before the limit, as a window of ±10–15 min. If not even one full cycle fits before the limit, you wake at the limit. On the sleep card you can also pick an earlier cycle.',
		/** `wokeSelf` is the button's text, shown in bold. */
		learns: (wokeSelf: string) =>
			`When you tap **${wokeSelf}** after a sleep, the app learns the baby’s own cycle. After at least 5 such wake-ups in the last 2 weeks it starts using it; until then it uses the cycle for the age.`,
		newborn:
			'For the first 2 weeks, and until the baby is back to birth weight, the limit is at most 3 h. When a new stage comes, the app tells you, but it does not change the limit by itself.',
		caution: 'This is a guide. What your pediatrician said is what counts.'
	},
	sharing: {
		/** One link: Family and sharing. */
		invite:
			'In [Family and sharing] you create an invitation for the role Parent, Caregiver or Viewer. The link works once, within 7 days; the person who opens it and signs in with a Google account sees the same and, depending on the role, can also log. Send it only to the person you are inviting.',
		live: 'Entries show up at once on every phone in the family, and each one shows who logged it.',
		report:
			'You can also send a doctor or relatives a **report link**: a copy of the chosen topics for the chosen period, which opens without signing in and expires by itself.'
	},
	notifications: {
		intro: 'They remind you even when the app is closed:',
		wake: '**Wake-up** during sleep, before the suggested wake-up time,',
		feed: '**Feeding** before the limit from the start of the last feed,',
		timer:
			'**Forgotten timer**: a feed paused for 15 min, one side running for 45 min, a nap running for 4 h or a night for 14 h.',
		/** One link: the Notifications settings. */
		setup:
			'Turn them on in [Notifications]. Each phone sets its own, including how many minutes ahead. A notification may arrive a minute late.'
	},
	install: {
		steps:
			'In Chrome on Android, tap the menu **⋮** and choose **Add to Home screen** (or **Install app**).',
		after:
			'The app then opens full screen from its icon, and notifications work reliably. Press and hold the icon for the shortcuts Sleep, Feeding and Diaper.'
	},
	offline: {
		body: 'The app opens even with no signal. Entries are saved on the phone at once and sent when the connection is back; then your partner sees them too.'
	},
	sources: {
		intro: 'The guidance in the app is based on these sources:',
		feed: '**Feeding**: AAP (HealthyChildren.org), CDC, CHOP. 3 h limit for a newborn: La Leche League; when it is lifted (birth weight): Mayo Clinic.',
		sleep:
			'**Sleep**: sleep cycles Grigg-Damberger 2016 (JCSM), Jenni et al. 2004, Hammad et al. 2026 (Sleep); sleep per 24 h NSF, AASM and AAP. Awake time between sleeps (Huckleberry, Sleep Foundation) is common practice, not research, so only as a guide.',
		diapers:
			'**Diapers and alerts on Home**: NHS, Cambridge University Hospitals (NHS), AAP (fever under 3 months, stool color), Mayo Clinic (back to birth weight by ~2 weeks).',
		tummy: '**Tummy time**: NHS, AAP (per Texas DSHS and CHOA).',
		/** Three links: the WHO charts for weight, length and head circumference. */
		growth:
			'**Growth**: WHO Child Growth Standards ([weight], [length], [head circumference]); low birth weight under 2,500 g per WHO.'
	},
	privacy: {
		where:
			'Entries and the baby’s profile are stored for your family in Google Firebase. Only its members can see them, that is, the people you invited.',
		reportLink:
			'If you create a **report link**, a copy of the report is saved (name, date of birth and the chosen topics). Anyone with the link can open it without signing in, until it expires or you cancel it in Family and sharing.',
		account:
			'Your name and email from your Google account are saved, so everyone can see who logged what.',
		push: 'If you turn on notifications, this phone’s notification address and the schedule of upcoming reminders are saved too; the app’s server then sends them.',
		noAds: '**No ads, no analytics, no trackers.**',
		/** One link: Data and export. */
		demo: 'Demo mode keeps everything on this phone only. You can download all entries in [Data and export].'
	},
	version: (version: string) => `Version ${version}`
};
