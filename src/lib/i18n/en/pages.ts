// The app's pages that have little text of their own: the layout around every
// page, Journal, the invitation landing page, Profile, the Report and the
// shared report that opens for anyone with the link.
import { pluralEn } from '../grammar';

export const pages = {
	layout: {
		/** The browser title before signing in. */
		title: 'Drimo',
		demo: 'Demo mode',
		signIn: 'Sign in'
	},
	journal: {
		clearFilter: 'Clear filter',
		filter: 'Filter',
		showOnly: 'Show only',
		swipeTip: 'Swipe left or right for another day.'
	},
	/** An invitation link opened by someone who already has a family. */
	join: {
		sameTitle: 'You’re already in this family',
		otherTitle: 'You’re already in another family',
		sameText: 'This invitation is to a family you’re already in.',
		otherText: 'To join your partner, sign out in the menu and open the link again.',
		continue: 'Continue'
	},
	profile: {
		editBaby: 'Edit baby’s profile',
		/** After the age: "born 3/5/2026". */
		born: (date: string) => `born ${date}`,
		nothingYet: 'Nothing yet',
		lastMeasurement: 'last measurement',
		addFirst: 'add the first measurement',
		report: 'Report for the doctor',
		reportText: 'Sleep, feeding, diapers and growth on one page',
		/** "Stage 2 of 6", followed by the stage's age range. */
		stage: (n: number, total: number) => `Stage ${n} of ${total}`,
		stageNote: 'Common guidance by age. Always talk it over with your pediatrician.'
	},
	report: {
		back: 'Back',
		title: 'Report for the doctor',
		days: (n: number) => `${n} ${pluralEn(n, 'day', 'days')}`,
		copied: 'Copied, paste it into a message',
		copyFailed: 'Couldn’t copy',
		savePdf: 'Save as PDF',
		share: 'Share'
	},
	/** The shared report, seen by people outside the family. */
	shared: {
		/** The browser title: "Report · Adam". */
		pageTitle: (name: string) => `Report · ${name}`,
		title: 'Shared report',
		failedTitle: 'Couldn’t load the report',
		failedText: 'Check your internet connection and try again.',
		retry: 'Try again',
		goneTitle: 'This link is no longer valid',
		goneText: 'It expired or the parents canceled it. Ask them for a new one.',
		/** After the date range: when the copy was made and until when the link works. */
		stamp: (date: string, time: string, until: string) =>
			`as of ${date} ${time} · valid until ${until}`,
		savePdf: 'Save as PDF',
		copyNote: 'A copy of the data from when the link was created; newer entries aren’t in it.'
	},
	/** An address the app does not have, or a page that failed to open. */
	error: {
		missingTitle: 'This page doesn’t exist',
		missingText: 'The address may be old or mistyped.',
		failedTitle: 'This page didn’t open',
		failedText: 'Check your internet connection and try again.',
		home: 'Go to Home'
	}
};
