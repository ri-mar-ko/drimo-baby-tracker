// The Overview page of one type (Sleep, Feeding, Diapers, Tummy time): the
// header, the period navigator, the cards and the charts. The numbers in the
// cards come from dayDetail, periodDetail and focusStats.
import { pluralEn } from '../grammar';

export const overview = {
	backHome: 'Back to Home',
	prevPeriod: 'Previous period',
	nextPeriod: 'Next period',
	/** The rows card: on the day view what is true right now, on a week or month a usual day. */
	now: 'Now',
	usually: 'Usually',
	/**
	 * The word that starts what a tile's change is held against ("↑ 25 min vs.
	 * last week"): the tile puts that part on its own line.
	 */
	versusWord: 'vs.',
	/** For screen readers, before a change shown as an arrow. */
	more: 'up',
	less: 'down',
	/** A story number that did not change. */
	same: 'same',
	/** The button under a chart that opens the tapped day: "Open 12/11". */
	openDay: (date: string) => `Open ${date}`,
	/** Under the night card when the number of naps changed. */
	napsChanged: {
		lead: (n: number) => `Last week usually ${n} ${pluralEn(n, 'nap', 'naps')} a day,`,
		rest: (n: number) =>
			`the week before ${n}. The number of naps changes with age; the app doesn’t adjust anything because of it.`
	},
	sleepChart: {
		title: 'Sleep per day',
		note: (from: number, to: number) =>
			`Typical range at this age: ${from}–${to} h, as a guide only`,
		night: 'Night',
		day: 'Day',
		detail: (total: string, night: string, day: string) => `${total} (night ${night}, day ${day})`
	},
	feedChart: {
		title: 'Feeds per day',
		note: (from: number, to: number) => `Typically ${from}–${to} a day`,
		feeds: 'Feeds',
		detail: (feeds: number, nursing: string) => `${feeds}× · nursing ${nursing}`
	},
	diaperChart: {
		title: 'Diapers per day',
		/** The minimum for the age; `dirty` 0 when only wet ones have one. */
		note: (wet: number, dirty: number) => `Minimum: ${wet} wet${dirty ? `, ${dirty} dirty` : ''}`,
		minWet: (wet: number) => `min. ${wet} wet`,
		detail: (wet: number, dirty: number) => `wet ${wet}×, dirty ${dirty}×`
	},
	tummyChart: {
		title: 'Tummy time per day',
		note: (min: number) => `Target ${min} min a day`,
		series: 'Tummy time',
		target: (min: number) => `target ${min} min`
	},
	patternDetail: (sleep: string, longest: string) => `sleep ${sleep}, longest ${longest}`,
	stretchChart: {
		title: 'Longest night stretch',
		series: 'Longest stretch',
		average: 'average'
	},
	nursingChart: {
		title: 'Nursing per day',
		note: 'Total time at the breast',
		series: 'Nursing'
	},
	stoolColor: 'Stool color',
	/** Names of the cards that have no heading of their own, in the list for arranging. */
	sections: { summary: 'Summary', numbers: 'Numbers' },
	arrange: {
		edit: 'Arrange cards',
		title: 'Cards on this page',
		dayNote:
			'Drag the handle to move a card; − hides it, + brings it back. For the day view, on this phone only. Week and month have their own.',
		periodNote:
			'Drag the handle to move a card; − hides it, + brings it back. For week and month, on this phone only. The day view has its own.'
	},
	swipeTip: 'Tip: swipe the chart left or right for another period.'
};
