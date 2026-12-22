// Settings: the menu, the page titles, the parents-only notice, Data and export,
// Baby profile, Appearance and the theme card.
import { pluralEn } from '../grammar';

export const settings = {
	title: 'Settings',
	/** The settings pages, as menu rows and as page titles. */
	pages: {
		profile: 'Baby profile',
		feeding: 'Feeding and waking',
		notifications: 'Notifications',
		family: 'Family and sharing',
		appearance: 'Appearance and entries',
		data: 'Data and export',
		help: 'Help and about'
	},
	signOut: 'Sign out',
	leaveDemo: 'Leave demo and sign in',
	parentsOnly: {
		title: 'Parents only',
		body: (role: string) =>
			`This setting changes what the whole family sees, so parents change it. Your role: ${role}.`,
		back: 'Back to Profile'
	},
	data: {
		exportCsv: 'Export CSV',
		/** The exported file's name. */
		csvFileName: (name: string) => `${name}-entries.csv`,
		exportNote: 'All entries in one file. Open it in Excel or Google Sheets.',
		backup: {
			save: 'Save a backup',
			/** The backup file's name: the baby's name and the day as 2026-12-20. */
			fileName: (name: string, day: string) => `${name}-backup-${day}.json`,
			restore: 'Restore from a backup',
			note: 'A backup is one file with every finished entry and the baby’s profile. Keep it somewhere safe: it brings entries back, and it is how you move to another setup.',
			reading: 'Reading the backup…',
			notBackup: 'This file isn’t a Drimo backup',
			newer: 'This backup is from a newer version of the app. Update the app first.',
			offline: 'Restoring needs internet. Connect and try again.',
			readFailed: 'Couldn’t read the entries. Check your connection and try again.',
			title: 'Restore this backup?',
			/** What the file holds: the baby's name, the day it was saved, how many entries. */
			file: (name: string, day: string, n: number) =>
				`${name}, saved ${day}: ${n} ${pluralEn(n, 'entry', 'entries')}.`,
			/** The first and the last day of the entries. */
			span: (from: string, to: string) => `From ${from} to ${to}.`,
			added: (n: number) => `${n} ${pluralEn(n, 'entry', 'entries')} will be added.`,
			broughtBack: (n: number) => `${n} deleted ${pluralEn(n, 'entry', 'entries')} will come back.`,
			kept: (n: number) =>
				`${n} ${pluralEn(n, 'is', 'are')} already here and ${pluralEn(n, 'stays as it is', 'stay as they are')}.`,
			nothing: 'Every entry of this backup is already here.',
			unreadable: (n: number) =>
				`${n} ${pluralEn(n, 'entry', 'entries')} in the file can’t be read and ${pluralEn(n, 'is', 'are')} left out.`,
			/** People who logged entries and aren't members here, by name. */
			strangers: (names: string[]) =>
				`Entries logged by people who aren’t in this family (${names.join(', ')}) will be saved under your name. To keep their names, invite them first and restore after they join.`,
			profile: 'Also the profile and settings',
			profileHint:
				'Name, date of birth, photo, feed limit, daily items and entry types from the backup.',
			confirm: 'Restore',
			cancel: 'Not now',
			/** While writing: how many of how many. */
			progress: (done: number, all: number) => `Restoring… ${done} of ${all}`,
			done: (n: number) => `${n} ${pluralEn(n, 'entry', 'entries')} restored`,
			profileDone: 'Profile restored',
			failed: 'The restore stopped. Nothing was lost: try again and it carries on.'
		},
		demoTitle: 'Demo data',
		demoNote:
			'Replaces the demo with new data: a newborn with a feed limit, an older baby with naps and nights, or a family just starting out.',
		replaceTitle: 'Replace the demo?',
		/** The demo's name is shown in bold. */
		replaceBody: (label: string) => ({
			before: 'All entries and settings in the demo will be replaced by the ',
			bold: `“${label}”`,
			after: ' demo. This can’t be undone.'
		}),
		replace: 'Replace',
		keep: 'Keep it',
		/** The toast after replacing: the demo's name, e.g. "Newborn". */
		replaced: (label: string) => `Demo: ${label.toLowerCase()}`
	},
	profile: {
		ageGuide: 'Guidance for this age'
	},
	appearance: {
		look: 'Appearance',
		types: 'Entry types',
		meal: 'Meal (solids)',
		visit: 'Doctor visit',
		typesNote: 'Types you switch on are offered under the + button.'
	},
	theme: {
		auto: 'Auto',
		light: 'Light',
		dark: 'Dark',
		ownHours: 'Custom hours',
		darkLook: 'Dark theme',
		inBabyNight: 'during the baby’s night',
		noteFixed: 'Always the same look.',
		noteOwn:
			'Dark theme during your own hours, for example from 17:00 in winter. The baby’s night does not change. Only on this phone.',
		noteAuto: 'The app turns dark during the baby’s night, so it isn’t bright at night feeds.',
		from: 'From',
		to: 'To',
		sheetNote:
			'When the app is dark on this phone. The baby’s night (sleep and feeding) does not change.'
	}
};
