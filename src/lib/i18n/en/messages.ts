// Toasts (store.svelte.ts, ui.svelte.ts) and the sign-in and family errors
// (session.svelte.ts).
export const messages = {
	toast: {
		syncError: 'Sync error',
		timerElsewhere: 'The timer is already running on the other phone',
		viewOnly: 'View only: parents and caregivers can log entries',
		/** Saved to another day than today: "Saved: Mon 12/14 08:00". */
		savedOn: (when: string) => `Saved: ${when}`,
		changeSaved: 'Change saved',
		changeSavedOn: (when: string) => `Change saved: ${when}`,
		sleepStarted: 'Sleep started',
		sleepStartedFeedSaved: 'Sleep started, feed saved',
		sleepStartedTummySaved: 'Sleep started, tummy time saved',
		sleepSaved: 'Sleep saved',
		finishFeedFirst: 'Finish the feed first',
		tummyStarted: 'Tummy time started',
		tummySaved: 'Tummy time saved',
		feedStarted: 'Feed started',
		feedStartedTummySaved: 'Feed started, tummy time saved',
		sleepSavedFeedRunning: 'Sleep saved, feed running',
		feedSaved: 'Feed saved',
		parentsOnly: 'Only parents can change settings',
		settingsFailed: 'Couldn’t save the settings',
		entryFailed: 'Couldn’t save the entry'
	},
	session: {
		/** The member's name when the Google account has none; saved with the family. */
		me: 'Me',
		notAllowed: 'This copy of Drimo already has its family. Ask a parent for an invitation.',
		loadFailed: 'Couldn’t load the account. Check your connection.',
		notConfigured:
			'Firebase isn’t set up: fill in .env as docs/self-hosting.md says. The demo works without it.',
		unauthorizedDomain: (host: string) =>
			`The address ${host} isn’t allowed in Firebase (Authentication → Settings → Authorized domains).`,
		popupBlocked:
			'The browser blocked the sign-in window. Allow pop-ups for this site and try again.',
		offline: 'Signing in needs the internet. Check your connection and try again.',
		googleOff: 'Google sign-in isn’t turned on in Firebase.',
		signInFailed: (code: string) => `Sign-in failed (${code}).`,
		loadFirst: 'The account has to load first. Check your connection and try again.',
		createFailed: 'Couldn’t create the family.',
		inviteInvalid: 'The invitation was already used or has expired. Ask a parent for a new one.',
		removed: 'You no longer have access to this family. Ask a parent for a new invitation.'
	}
};
