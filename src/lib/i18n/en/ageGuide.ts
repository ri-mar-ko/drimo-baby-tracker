// Guidance for this age (AgeGuide.svelte) and the plan from birth to 2 years
// (StagePlan.svelte). Times come formatted ("2 h 30 min"), ages as a label.
import { pluralEn } from '../grammar';

export const ageGuide = {
	/** `age` is the age label, e.g. "5 weeks 2 days". */
	forAge: (age: string) => `For age ${age} (by date of birth)`,
	/** Feeds a day and the usual gap; the row is titled with the entry type. */
	/** Feeds a day and the usual gap ("2–3 h"); the row is titled with the entry type. */
	feeds: (from: number, to: number, gap: string) => `${from}–${to}× a day, every ${gap}`,
	formula: {
		label: 'Formula',
		value: (ml: number, max: number) =>
			`about ${ml} ml a day, at most ${max} ml (as a guide, follow hunger cues)`
	},
	wake: {
		label: 'Wake to feed at the latest',
		off: 'limit is off, no waking',
		/**
		 * The longest gap from the start of a feed: a newborn's 3 h cap, a limit for
		 * the day only, or a different limit for the night (`night`, formatted).
		 */
		value: ({
			gap,
			newborn,
			dayOnly,
			night
		}: {
			gap: string;
			newborn: boolean;
			dayOnly: boolean;
			night?: string;
		}) =>
			`${gap} from the start of a feed${newborn ? ' (newborn: max. 3 h)' : dayOnly ? ', daytime only' : night ? `, ${night} at night` : ''}`
	},
	sleep: {
		label: 'Sleep per 24 h',
		value: (from: number, to: number) => `${from}–${to} h`
	},
	cycle: {
		label: 'Sleep cycle',
		learned: (min: number, wakeUps: number) =>
			`~${min} min (learned from ${wakeUps} ${pluralEn(wakeUps, 'wake-up', 'wake-ups')})`,
		/** By age; `samples` wake-ups of the 5 needed to learn it, 0 for none yet. */
		byAge: (min: number, samples: number) =>
			`~${min} min (by age${samples ? `, ${samples}/5 wake-ups to learn it` : ''})`
	},
	awake: {
		label: 'Awake time between sleeps',
		value: (from: number, to: number) => `${from}–${to} min (as a guide)`
	},
	diapers: 'Diapers',
	tummy: (hint: string, min: number) => `${hint} (~${min} min total)`,
	plan: {
		title: 'Plan: from birth to 2 years',
		intro:
			'Typical guidance by age; every baby is different. Always talk it over with your pediatrician.',
		/** The stage the baby is in. */
		current: (name: string) => `${name} · now`,
		/** A stage's age range and the date it starts. */
		rangeFrom: (range: string, date: string) => `${range}, from ${date}`,
		regainedStarts:
			'Starts once the baby is back to birth weight and gaining, at the earliest after 2 weeks.',
		waitingForWeight: 'Waiting for a weigh-in.'
	}
};
