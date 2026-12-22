// The widgets on Home (HomeWidgets, Widget, homeWidgets.ts).
import type { Side } from '../../types';
import { pluralEn } from '../grammar';

export const widgets = {
	/** Widget titles that are not an entry type's title. */
	titles: {
		diaper: 'Diapers',
		tummy: 'Tummy time',
		daily: 'Daily',
		other: 'Other'
	},
	nothingYet: 'Nothing yet',
	noEntries: 'no entries',
	noEntry: 'no entry',
	noEntryToday: 'no entry today',
	/** "2 h 05 min ago" */
	ago: (span: string) => `${span} ago`,
	/** "· in 40 min" after a time */
	inSpan: (span: string) => `in ${span}`,
	sleep: {
		awakeFor: (span: string) => `Awake ${span}`,
		/** The naps of a past day, and the longest night stretch when there is one. */
		naps: (n: number, longestNight: string | null) =>
			`${n} ${pluralEn(n, 'nap', 'naps')}${longestNight ? ` · longest at night ${longestNight}` : ''}`,
		longest: (span: string) => `longest ${span}`,
		tapWhenAsleep: 'tap the button when asleep',
		/** "since yesterday 23:10 · slept 1 h 20 min"; `day` only when it was not today. */
		since: (day: string | null, at: string, slept: string) =>
			`since ${day ? `${day} ` : ''}${at} · slept ${slept}`,
		sleptToday: 'slept today',
		startNow: 'Asleep now',
		/** Before the wake time in bold. */
		wakeIfAsleepNow: 'If asleep now, wake',
		wakeRightAway: 'right away',
		/** Before the usual time in bold. */
		bedtimeAround: 'Bedtime around',
		asleepAround: 'Usually asleep around'
	},
	feed: {
		/** Today's amounts on a past day. */
		bottleAmount: (ml: number) => `bottle ${ml} ml`,
		mixedAmount: (breast: string, ml: number) => `nursing ${breast} · bottle ${ml} ml`,
		breastAmount: (breast: string) => `nursing ${breast}`,
		bottleHint: 'log a bottle with the button below',
		breastHint: 'tap the side you start with',
		/** Labels of today's number (feedToday). */
		todayBottle: 'bottle today',
		todayMixed: (ml: number) => `today · bottle ${ml} ml`,
		todayBreast: 'nursing today',
		/** In bold, when the feed limit has passed. */
		timeToFeed: 'Time to feed',
		limitWas: (at: string) => `limit was ${at}`,
		/** The limit counts from the start of a session that ended with a top-up. */
		topUpFrom: (at: string) => `from ${at} (with top-up)`,
		/** Before the deadline in bold. */
		feedBy: 'Feed by',
		startSide: (side: Side, next: boolean) =>
			`Start nursing, ${side === 'L' ? 'left' : 'right'} side${next ? ' (next)' : ''}`,
		addBottle: (lastMl: number | null) => `Add bottle${lastMl ? `, last ${lastMl} ml` : ''}`,
		bottleMl: (ml: number) => `Bottle ${ml} ml`
	},
	diaper: {
		count: (n: number) => `${n} ${pluralEn(n, 'diaper', 'diapers')}`,
		todayCount: (n: number) => `today · ${n} ${pluralEn(n, 'diaper', 'diapers')}`,
		oneTap: 'log with one tap',
		/** Guidance: the fewest wet diapers a day at this age. */
		wetMin: (n: number) => `at least ${n} wet a day`,
		/** The toast after a one-tap diaper: "Diaper: wet". */
		logged: (kind: string) => `Diaper: ${kind}`,
		logNow: (kind: string) => `${kind} now`
	},
	tummy: {
		/** "3× today" */
		times: (n: number, today: boolean) => `${n}×${today ? ' today' : ''}`,
		/** A baby who rolls or crawls: the time is recorded, no target. */
		timesNoTarget: (n: number, today: boolean) => `${n}×${today ? ' today' : ''}, no daily target`,
		floorPlay: 'free floor play',
		startNow: 'Start tummy time now'
	},
	growth: {
		titleOn: (date: string) => `Growth · ${date}`,
		birthWeight: 'birth weight',
		addFirst: 'add first measurement',
		weighed: (when: string) => `weighed ${when}`,
		/** Two days or more. */
		daysAgo: (n: number) => `${n} ${pluralEn(n, 'day', 'days')} ago`,
		lengthHead: 'length · head',
		length: 'length',
		head: 'head',
		lastWeighed: 'last weighed',
		measure: 'Measure'
	},
	meal: {
		tapToLog: 'tap to log a meal'
	},
	daily: {
		add: 'Add',
		notYet: 'not yet',
		/** "1 of 3" */
		doneOf: (done: number, total: number) => `${done} of ${total}`,
		ownItem: 'your own daily item',
		givenAt: (at: string) => `given at ${at}`,
		/** The round + of a row, for screen readers. */
		logNow: (name: string) => `Log ${name} now`,
		/** The check mark of a row: it opens the entry. */
		edit: (name: string, at: string) => `${name}, given at ${at}. Edit the entry`,
		open: 'Daily items: open the list'
	},
	other: {
		examples: 'bath, medicine, temperature, vitamin D',
		heading: (today: boolean) => `Other${today ? ' today' : ''}`
	},
	/** The offer to hide a widget nobody used for two weeks; the widget's title in bold between. */
	unused: {
		before: '',
		after: ' not logged for two weeks. Hide from Home?',
		keep: 'Keep',
		hide: 'Hide',
		hidden: (title: string) => `${title}: hidden`
	},
	arrange: {
		help: 'Drag the handle, − hides, + brings back. Only on this phone.',
		edit: 'Edit Home',
		reset: 'Default order',
		done: 'Done',
		show: (title: string) => `Show ${title}`,
		hide: (title: string) => `Hide ${title}`,
		move: (title: string) => `Move ${title}`
	}
};
