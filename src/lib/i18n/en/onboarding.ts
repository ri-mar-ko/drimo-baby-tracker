// The sign-in screen and the first run after sign-in: joining a family by an
// invitation link, or setting up the baby in two steps.
export const onboarding = {
	login: {
		title: 'Sleep, feeds and diapers in one place',
		lead: 'Log together from both phones. It works offline and syncs when you’re back online.',
		signIn: 'Sign in with Google',
		signingIn: 'Signing in…',
		demo: 'Try it with demo data',
		/** A build without a Firebase project: the public demo, or a setup that isn't finished. */
		noSignIn:
			'This copy has no sign-in set up, so it runs on demo data only. What you enter stays on this phone.',
		source: 'Host it for your family'
	},
	/** The signed-in account at the top; the e-mail address is shown in bold. */
	signedInAs: (email: string) => ({ before: 'Signed in as ', bold: email, after: '' }),
	changeAccount: 'Switch account',
	hello: (name: string) => `Hi, ${name}`,
	invite: {
		title: 'Family invitation',
		lead: 'You’ll join the family and see all entries in real time.',
		/** Followed by the role's name in bold. */
		yourRole: 'Your role:',
		/** What the role may do, after its name. */
		roleNote: {
			parent: 'you log and set up everything',
			carer: 'you log and edit entries',
			viewer: 'you see entries, you don’t log'
		},
		join: 'Join',
		joining: 'Joining…',
		createInstead: 'Set up a new family instead',
		offline: 'Joining a family needs internet. Connect and try again.'
	},
	/** The account could not be read, so it is not known whether it has a family yet. */
	loadFailed: {
		title: 'Couldn’t load your account',
		note: 'If you already belong to a family, it opens once the account loads. Don’t create a new family yet.',
		retry: 'Try again',
		loading: 'Loading…'
	},
	/** This copy already has its family, and this account is not in it. */
	started: {
		title: 'Ask for an invitation',
		text: 'This copy of Drimo already has its family. Ask a parent to send you an invitation (Profile → Family and sharing) and open the link on this phone.'
	},
	/** Step 1: who the baby is. */
	baby: {
		title: 'Who’s new here?',
		inviteHint:
			'If your partner already set up the family, ask them for an invitation (Profile → Family and sharing) and open the link.',
		name: 'Name',
		namePlaceholder: 'Type a name',
		birthDate: 'Date of birth',
		/** In place of the date while none is picked. */
		pickDate: 'choose',
		sex: 'Sex',
		boy: 'Boy',
		girl: 'Girl',
		birthWeight: 'Birth weight',
		optional: 'optional',
		weightHint: 'in grams, e.g. 3450',
		next: 'Next'
	},
	/** Step 2: feeding. */
	feeding: {
		title: 'How is the baby fed?',
		breast: 'Breast milk',
		formula: 'Formula',
		mixed: 'Both',
		/** Asked from 6 weeks: whether the feed limit applies. */
		limitTitle: 'Use a feed limit?',
		limitAll: 'Always',
		limitDay: 'Daytime only',
		limitOff: 'No limit',
		limitNote:
			'With a limit, the app shows when to feed by and when to wake. Without it, sleep is just a timer. The default is what’s typical at this age; you can change it anytime.',
		gapTitle: 'Longest feed gap',
		gapNote:
			'Counted from the start of a feed; the app suggests wake times from it. Until the baby is back to birth weight, 3 h at most. You can change it later in Feeding and waking; always talk it over with your pediatrician.',
		/** Asked between 2 weeks and 3 months. */
		regainedTitle: (name: string) => `Is ${name} back to birth weight?`,
		yes: 'Yes',
		notYet: 'Not yet',
		regainedNote: 'Until then, the app plans on waking at night too.',
		start: 'Start',
		creating: 'Creating…',
		back: 'Back',
		offline: 'Creating a family needs internet. Connect and try again.'
	}
};
