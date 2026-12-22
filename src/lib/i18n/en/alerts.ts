// The nudges on Home (guidance/alerts.ts). General guidance, never a diagnosis.
// `sex` is for languages with gendered words; English says "the baby".
import type { Sex } from '../../types';

export const alerts = {
	fever: {
		/** `day` is "" for today, else "yesterday" or the date. */
		title: (celsius: string, day: string, time: string) =>
			`Temperature ${celsius} °C ${day ? `${day} ` : ''}at ${time}`,
		/** `highest`: a lower reading came after it, so say why it stays. */
		under3Months: (highest: boolean) =>
			`${highest ? 'Highest reading in 24 h. ' : ''}For a baby under 3 months, a temperature of 38 °C or more is a reason to call the doctor or emergency services right away.`,
		later: (highest: boolean) =>
			`${highest ? 'Highest reading in 24 h. ' : ''}Watch how the baby is doing and offer fluids. If you’re worried, call your pediatrician.`
	},
	pale: {
		title: 'Pale or white stool',
		text: 'It may be linked to the liver. Call your pediatrician today.'
	},
	blood: {
		title: 'Blood in stool',
		text: 'Call your pediatrician and say how long you’ve been seeing it.'
	},
	black: {
		title: 'Black stool after the first days',
		text: 'Meconium usually comes only in the first days. Black stool later can mean blood: call your pediatrician today.'
	},
	wetYesterday: {
		title: 'Fewer wet diapers yesterday',
		text: ({ wet, target }: { wet: number; target: number; sex: Sex | undefined }) =>
			`${wet}× logged, the usual is at least ${target}×. If it goes on, or the baby is sleepy and isn’t drinking much, check with your pediatrician.`
	},
	noWet: {
		title: (span: string) => `Last wet diaper ${span} ago`,
		text: ({ formula }: { formula: boolean; sex: Sex | undefined }) =>
			`A wet diaper every few hours is typical. If there’s no wet diaper for longer, ${formula ? 'offer a feed' : 'offer the breast'} and keep an eye on the baby.`
	},
	noDirty: {
		title: ({ span }: { span: string; sex: Sex | undefined }) => `No poop for ${span}`,
		text: 'In the first weeks at least 2× a day is typical. If it goes on, check with your pediatrician.'
	},
	feedLate: {
		title: (span: string) => `Feed ${span} late`,
		text: 'More time has passed since the start of the last feed than your limit.'
	},
	regainedTitle: 'Back to birth weight yet?',
	regainedFirst:
		'The latest weigh-in is above the first one, but the app doesn’t know the birth weight. Enter it in the baby’s profile and talk it over with your pediatrician.',
	notRegained: {
		title: 'Still under birth weight',
		text: 'It’s usually regained within 2 weeks. Bring it up with your pediatrician at the next checkup.'
	},
	/** Slovak needs the baby's sex here; English does not. */
	askWeight: ((): string =>
		'Until the app knows the baby is back to birth weight, the 3 h limit holds at night too. Enter the birth weight in the profile and log the current weight; then the next stage shows. Most babies regain it within 2–3 weeks; talk it over with your pediatrician.') as (
		sex: Sex | undefined
	) => string
};
