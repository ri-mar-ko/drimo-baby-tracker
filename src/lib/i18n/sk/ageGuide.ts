import type { ageGuide as en } from '../en/ageGuide';
import type { Shape } from '../shape';

export const ageGuide = {
	forAge: (age: string) => `Pre vek ${age} (podľa dátumu narodenia)`,
	feeds: (from: number, to: number, gap: string) => `${from}–${to}× denne, každé ${gap}`,
	formula: {
		label: 'Umelé mlieko',
		value: (ml: number, max: number) =>
			`približne ${ml} ml za deň, najviac ${max} ml (orientačne, riaďte sa hladom)`
	},
	wake: {
		label: 'Budiť na kŕmenie najneskôr',
		off: 'limit je vypnutý, nebudí sa',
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
			`${gap} od začiatku kŕmenia${newborn ? ' (novorodenec: max. 3 h)' : dayOnly ? ', len cez deň' : night ? `, v noci ${night}` : ''}`
	},
	sleep: {
		label: 'Spánok za 24 h',
		value: (from: number, to: number) => `${from}–${to} h`
	},
	cycle: {
		label: 'Spánkový cyklus',
		learned: (min: number, wakeUps: number) => `~${min} min (naučené z ${wakeUps} prebudení)`,
		byAge: (min: number, samples: number) =>
			`~${min} min (podľa veku${samples ? `, ${samples}/5 prebudení na učenie` : ''})`
	},
	awake: {
		label: 'Čas hore medzi spánkami',
		value: (from: number, to: number) => `${from}–${to} min (orientačne)`
	},
	diapers: 'Plienky',
	tummy: (hint: string, min: number) => `${hint} (spolu ~${min} min)`,
	plan: {
		title: 'Plán: od narodenia po 2 roky',
		intro: 'Bežné odporúčania podľa veku, každé bábätko je iné. Vždy to prebrať s pediatrom.',
		current: (name: string) => `${name} · teraz`,
		rangeFrom: (range: string, date: string) => `${range}, od ${date}`,
		regainedStarts: 'Začína, keď dobehne pôrodnú váhu a priberá, najskôr po 2 týždňoch.',
		waitingForWeight: 'Teraz čaká na váhu.'
	}
} satisfies Shape<typeof en>;
