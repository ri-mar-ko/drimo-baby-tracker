// The live cards on Home: a running sleep, nursing or tummy time (LiveCard, NowCard).
import type { Side } from '../../types';

export const live = {
	/** The link to the detail page under today's number. */
	overview: 'Overview',
	/** A paused feed or tummy time, with when it started (a tap on the line moves that start). */
	pausedSince: (at: string) => `Paused · started ${at}`,
	/** The time picker for a timer started late. */
	startedAt: 'Started at',
	sleep: {
		since: (at: string) => `Asleep since ${at}`,
		editStart: (at: string) => `Asleep since ${at}, edit start`,
		edit: 'Edit sleep',
		fellAsleepAt: 'Fell asleep at',
		whenToWake: 'When to wake',
		wakeNow: 'wake now',
		/** The wake window: "window 15:10–15:40". */
		window: (from: string, to: string) => `window ${from}–${to}`,
		tip: 'Waking tip',
		/** Opens the tip on light sleep; `learned` when the cycle comes from this baby's own sleeps. */
		cycleNote: (min: number, learned: boolean) =>
			`Cycle ${min} min (${learned ? 'baby’s own' : 'by age'}).`,
		/** Small labels over the times on the bar. */
		fellAsleep: 'asleep',
		now: 'now',
		limit: 'limit',
		/** A chip: wake at the end of this cycle. */
		wake: 'wake',
		cycleNth: (k: number) => `cycle ${k}`,
		cyclePast: '(past)',
		backTo: (at: string) => `Back to suggested ${at}`,
		/** Past the feed limit, or past the wake window: in red. */
		overdueSince: (at: string) => `Feed past the limit since ${at}`,
		wakeBy: (at: string) => `Wake by ${at}`,
		/** Which sleep of the day this is, lowercase (the card capitalizes it). */
		nthSleepToday: (n: number) => `sleep ${n} today`,
		nightSleep: 'night sleep',
		nthNapToday: (n: number) => `nap ${n} today`,
		noLimit: 'no limit, no waking',
		/** Before the window in bold. */
		wakeAround: 'Wake around',
		napCap: (at: string) => `longest nap until ${at}`,
		morningWake: (at: string) => `morning wake-up ${at}`,
		usuallyNap: (span: string, until: string) =>
			`A nap like this usually lasts ${span}, until ${until}.`,
		usuallyNight: (span: string, until: string) =>
			`This stretch of night usually lasts ${span}, until ${until}.`
	},
	feed: {
		editStart: (at: string) => `Nursing since ${at}, edit start`,
		sideSince: (side: Side, at: string) => `${side === 'L' ? 'Left' : 'Right'} side since ${at}`,
		edit: 'Edit nursing',
		pauseSide: (side: Side) => `Pause, ${side === 'L' ? 'left' : 'right'} side`,
		resumeSide: (side: Side) => `Resume, ${side === 'L' ? 'left' : 'right'} side`
	},
	tummy: {
		since: (at: string) => `Tummy time since ${at}`,
		editStart: (at: string) => `Tummy time since ${at}, edit start`,
		edit: 'Edit tummy time',
		/** Today's total, with the day's target when there is one (0: none). */
		today: (min: number, target: number) =>
			target ? `Today ${min} of ${target} min` : `Today ${min} min`
	}
};
