import type { stages as en } from '../en/stages';
import { g } from '../grammar';
import type { Shape } from '../shape';
import type { Sex } from '../../types';

export const stages = {
	stage: {
		newborn: { name: 'Novorodenec', range: 'kým nedobehne pôrodnú váhu', news: '' },
		regained: {
			name: 'Po dobehnutí váhy',
			range: 'do 6 týždňov',
			news: 'Po dobehnutí pôrodnej váhy už budenie na kŕmenie nie je odporúčanie, len vaša voľba.'
		},
		firstStretches: {
			name: 'Prvé dlhšie úseky',
			range: '6 týždňov – 3 mesiace',
			news: 'Po 6. týždni môže byť stolica oveľa zriedkavejšia, u dojčených detí aj raz za pár dní. Kakanie už nestrážime, cikanie áno.'
		},
		sleepMatures: {
			name: 'Spánok dozrieva',
			range: '3–4 mesiace',
			news: 'Okolo 3–4 mesiacov dozrieva spánok. U niektorých detí sa na pár týždňov zhorší, u iných zlepší.'
		},
		dailyRhythm: {
			name: 'Denný rytmus',
			range: '4–6 mesiacov',
			news: 'Spánok sa delí na zdriemnutia a noc; v Kŕmenie a budenie si môžete nastaviť vlastné najdlhšie zdriemnutie a ranné budenie. Príkrmy sa podľa krajiny začínajú medzi 17. a 26. týždňom.'
		},
		solids: {
			name: 'Začínajú príkrmy',
			range: '6–9 mesiacov',
			news: 'Okolo 6 mesiacov sa pridávajú príkrmy, mlieko ostáva hlavnou stravou.'
		},
		mealsNaps: {
			name: 'Jedlá a zdriemnutia',
			range: '9–12 mesiacov',
			news: 'Bežne tri jedlá denne a mlieko k nim, kŕmenie sa riadi jedlami.'
		},
		toddler: {
			name: 'Batoľa',
			range: '1–2 roky',
			news: 'Kravské mlieko môže byť nápojom, pohár namiesto fľaše. Pravidlá bezpečného spánku platili pre prvý rok.'
		}
	},
	lines: {
		toddlerMeals: 'Jedlá s rodinou, dojčenie podľa vás',
		toddlerSleep: '11–14 h za 24 h, s denným spánkom',
		toddlerAwake: (hours: string) => `Čas hore ${hours}, orientačne`,
		newbornFeeds: (from: number, to: number) => `${from}–${to}× denne, budiť najneskôr po 3 h`,
		feeds: (from: number, to: number, hours: string) =>
			`${from}–${to}× denne, bežný odstup ${hours}`,
		newbornSleep: (from: number, to: number) => `${from}–${to} h za 24 h, budiť aj v noci`,
		sleep: ({ from, to, sex }: { from: number; to: number; sex: Sex | undefined }) =>
			`${from}–${to} h za 24 h, v noci ${g('ho', 'ju', sex)} podľa odporúčaní netreba budiť`,
		mayo: 'Mayo Clinic: budiť najmä vtedy, keď od kŕmenia prešli viac ako 4 h; dlhší odstup preber s pediatrom',
		swaddle: 'Keď sa začne pretáčať, prestaňte zavinovať',
		solids: 'Okolo 6 mesiacov sa pridávajú príkrmy, dojčenie pokračuje',
		cycle: (cycle: number, from: number, to: number) =>
			`Spánkový cyklus ~${cycle} min, čas hore ${from}–${to} min, orientačne`
	}
} satisfies Shape<typeof en>;
