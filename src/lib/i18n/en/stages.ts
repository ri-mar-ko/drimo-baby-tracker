// The plan from birth to 2 years (guidance/stages.ts): each stage's name, age
// range and the news said once on Home, then the lines of the plan.
import type { Sex } from '../../types';

export const stages = {
	stage: {
		newborn: { name: 'Newborn', range: 'until back to birth weight', news: '' },
		regained: {
			name: 'Back to birth weight',
			range: 'up to 6 weeks',
			news: 'Once the baby is back to birth weight, waking for feeds is no longer a recommendation, just your choice.'
		},
		firstStretches: {
			name: 'First longer stretches',
			range: '6 weeks – 3 months',
			news: 'After week 6, poop can come much less often; in breastfed babies even once every few days. The app stops watching dirty diapers but still watches wet ones.'
		},
		sleepMatures: {
			name: 'Sleep matures',
			range: '3–4 months',
			news: 'Around 3–4 months sleep matures. For some babies it gets worse for a few weeks, for others it gets better.'
		},
		dailyRhythm: {
			name: 'Daily rhythm',
			range: '4–6 months',
			news: 'Sleep splits into naps and the night; in Feeding and waking you can set your own longest nap and morning wake-up. Depending on the country, solids start between week 17 and week 26.'
		},
		solids: {
			name: 'Solids begin',
			range: '6–9 months',
			news: 'Around 6 months solids are added; milk stays the main food.'
		},
		mealsNaps: {
			name: 'Meals and naps',
			range: '9–12 months',
			news: 'Usually three meals a day with milk alongside; feeding follows the meals.'
		},
		toddler: {
			name: 'Toddler',
			range: '1–2 years',
			news: 'Cow’s milk can now be a drink, from a cup instead of a bottle. The safe sleep rules were for the first year.'
		}
	},
	/** The lines of one stage in the plan. `hours` is a range like "2–3 h". */
	lines: {
		toddlerMeals: 'Family meals, nursing as you choose',
		toddlerSleep: '11–14 h per 24 h, with daytime sleep',
		toddlerAwake: (hours: string) => `Awake time ${hours}, as a guide`,
		newbornFeeds: (from: number, to: number) =>
			`${from}–${to}× a day, wake after 3 h at the latest`,
		feeds: (from: number, to: number, hours: string) =>
			`${from}–${to}× a day, typical gap ${hours}`,
		newbornSleep: (from: number, to: number) => `${from}–${to} h per 24 h, wake at night too`,
		sleep: ({ from, to }: { from: number; to: number; sex: Sex | undefined }) =>
			`${from}–${to} h per 24 h, guidance says no need to wake the baby at night`,
		mayo: 'Mayo Clinic: wake mainly when more than 4 h have passed since a feed; discuss a longer gap with your pediatrician',
		swaddle: 'Once the baby starts to roll, stop swaddling',
		solids: 'Around 6 months solids are added; nursing goes on',
		cycle: (cycle: number, from: number, to: number) =>
			`Sleep cycle ~${cycle} min, awake time ${from}–${to} min, as a guide`
	}
};
