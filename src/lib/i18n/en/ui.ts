// The shared controls (components/ui): the bottom sheet, the time and
// duration pickers and the month grid. Mostly text for screen readers.

export const ui = {
	/** The day chip over a time picker: "Day: today, change". */
	changeDay: (day: string) => `Day: ${day}, change`,
	sheet: {
		close: 'Close',
		back: 'Back'
	},
	durationPicker: {
		minus: 'Minus one minute',
		plus: 'Plus one minute',
		slider: 'Duration in minutes'
	},
	monthGrid: {
		previous: 'Previous month',
		next: 'Next month',
		wholeMonth: 'Whole month',
		/** A day button: "Monday, 12/14, with entries". */
		withEntries: (day: string) => `${day}, with entries`
	},
	timeChips: {
		/** The picker's name when the host gives it no label. */
		time: 'Time',
		/** While stepping: how long ago the chosen time is. */
		ago: (span: string) => `${span} ago`,
		/** The time chip of a time that stands: "Started at 14:05, change". */
		changeTime: (label: string, time: string) => `${label} ${time}, change`,
		earlier: (min: number) => `${min} min earlier`,
		later: (min: number) => `${min} min later`
	},
	timeRing: {
		picker: 'Sleep time picker',
		changeLength: (length: string) => `Duration: ${length}. Change`,
		endNow: 'End now'
	},
	timeWheels: {
		hours: 'hours',
		minutes: 'minutes'
	}
};
