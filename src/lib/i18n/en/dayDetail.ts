// The day view of the Sleep, Feeding and Diapers Overview (dayDetail.ts): the
// "Now" rows, the story card and the tiles. `change` is an arrow with its
// amount ("↑ 25 min", "→ same"); `span` and `dur` are formatted durations.
import type { Sex } from '../../types';
import { pluralEn } from '../grammar';

/** "your limit of 3 h" / "the limit": `value` is "" when the limit changed during the day. */
const limitWords = (own: boolean, value: string) =>
	`${own ? 'your limit' : 'the limit'}${value ? ` of ${value}` : ''}`;

export const dayDetail = {
	/** An arrow with no change. */
	same: '→ same',
	/** What a change is held against. */
	versus: {
		yesterdayNow: (change: string) => `${change} vs. yesterday at this time`,
		dayBefore: (change: string) => `${change} vs. the day before`,
		yesterday: (change: string) => `${change} vs. yesterday`,
		previous: (change: string) => `${change} vs. the day before`,
		nightBefore: (change: string) => `${change} vs. the night before`
	},
	ago: {
		now: 'now',
		span: (span: string) => `${span} ago`,
		hours: (h: number) => `${h} h ago`,
		days: (n: number) => `${n} ${pluralEn(n, 'day', 'days')} ago`
	},
	/** "1 day 4 h", "3 days". */
	longSpan: (days: number, hours: number) =>
		`${days} ${pluralEn(days, 'day', 'days')}${hours ? ` ${hours} h` : ''}`,
	from: (time: string) => `from ${time}`,
	sleep: {
		asleepSince: 'Asleep since',
		usuallyLasts: 'Usually lasts',
		until: (time: string) => `until ${time}`,
		awakeSince: 'Awake since',
		lastSleep: 'Last sleep',
		usuallyAwake: 'Usually awake for',
		bedtimeAround: 'Bedtime around',
		napAround: 'Falls asleep around',
		/** Under the Night card; `which` is lastNight or nightBefore. */
		nightStretch: ({ nights, avg, max, which }: NightStretch) =>
			`Longest stretch over the last ${nights} nights: ${avg} on average, ${max} at most (${which}).`,
		lastNight: 'last night',
		/** The night that ended on this day: "Sat 12/12". */
		nightBefore: (day: string) => `night before ${day}`,
		naps: 'Naps',
		napsTotal: (dur: string) => `${dur} total`,
		usually: (dur: string) => `usually ${dur} each`,
		sleeps: 'Sleeps',
		average: (dur: string) => `average ${dur}`,
		last24h: 'Last 24 h',
		band: (from: number, to: number) => `usually ${from}–${to} h at this age`,
		bedtime: 'Bedtime',
		longestNight: 'Longest night stretch',
		longestSleep: 'Longest sleep',
		longestAwake: 'Longest awake',
		stillAwake: (time: string) => `since ${time}, still awake`
	},
	feed: {
		nursingSince: 'Nursing since',
		lastFeed: 'Last feed',
		took: 'Lasted',
		sides: (left: number, right: number) => `L ${left} · R ${right} min`,
		left: 'left',
		right: 'right',
		next: 'Next',
		leftBreast: 'Left breast',
		rightBreast: 'Right breast',
		timeToFeed: 'Time to feed',
		limitWas: 'limit was',
		feedBy: 'Feed by',
		in: (span: string) => `in ${span}`,
		story: {
			title: 'Night and day',
			hint: (from: string, to: string) => `night ${from} – ${to}`,
			longestNightGap: 'longest night gap',
			atNight: 'at night',
			byDay: 'by day',
			/** No gap over the limit. `today` false is an earlier day. */
			allWithin: ({ today, own, value }: Judged) =>
				`All gaps ${today ? 'today' : 'that day'} were within ${limitWords(own, value)}.`,
			/** `n` gaps over the limit, the longest `span` from `from` to `to`. */
			over: ({ n, today, own, value, span, from, to }: Over) =>
				n === 1
					? `1 gap ${today ? 'today' : 'that day'} was over ${limitWords(own, value)}: ${span} (${from} – ${to}).`
					: `${n} gaps ${today ? 'today' : 'that day'} were over ${limitWords(own, value)}, the longest ${span} (${from} – ${to}).`,
			nightsAverage: (nights: number, avg: string) =>
				`Last ${nights} nights: ${avg}× a night on average.`,
			/** Today: the last 24 hours, and the usual range for the age when it is known. */
			last24h: (n: number, band: [number, number] | null) =>
				`Last 24 h: ${n} ${pluralEn(n, 'feed', 'feeds')}.${band ? ` ${band[0]}–${band[1]} is typical at this age; every child is different.` : ''}`,
			/** An earlier day: only the usual range. */
			band: (from: number, to: number) =>
				`${from}–${to} feeds per 24 h are typical at this age; every child is different.`
		},
		even: 'Even',
		bothSides: 'both sides the same',
		leftMore: (dur: string) => `Left +${dur}`,
		moreThanRight: 'more than right',
		rightMore: (dur: string) => `Right +${dur}`,
		moreThanLeft: 'more than left',
		avgGap: 'Avg. gap',
		longestFrom: (dur: string, time: string) => `longest ${dur} from ${time}`,
		startToStart: 'start to start',
		nursingTotal: 'Nursing total',
		usuallyByNow: (dur: string) => `usually ${dur} by now`,
		usuallyADay: (dur: string) => `usually ${dur} a day`,
		avgFeed: 'Avg. feed',
		oneNursing: 'per nursing',
		bottleTotal: 'Bottle total',
		bottles: (n: number, avg: string) => `${n}× · average ${avg}`,
		leftRight: 'Left / right',
		sideTimes: (left: string, right: string) => `L ${left} · R ${right}`,
		notAFeed: 'not counted as feeds'
	},
	diaper: {
		lastWet: 'Last wet diaper',
		lastDirty: 'Last dirty diaper',
		usuallyByNow: (n: string) => `usually ${n} by now`,
		minADay: (n: number) => `at least ${n} a day at this age`,
		lastWeek: (n: number) => `${n}× in the last 7 days`,
		wet24h: 'Wet in 24 h',
		min: (n: number) => `at least ${n} at this age`,
		longestWithout: 'Longest poop gap',
		/** Slovak says whose pause it is ("his"/"her"), by `sex`; English leaves it out. */
		longestPause: ((): string => 'longest in 14 days') as (sex: Sex | undefined) => string
	}
};

export interface NightStretch {
	nights: number;
	avg: string;
	max: string;
	which: string;
}
export interface Judged {
	today: boolean;
	own: boolean;
	/** The limit as a duration, or "" when more than one limit held. */
	value: string;
}
export interface Over extends Judged {
	n: number;
	span: string;
	from: string;
	to: string;
}
