import type { reportView as en } from '../en/reportView';
import type { Shape } from '../shape';

export const reportView = {
	birthDate: 'Dátum narodenia',
	age: 'Vek',
	period: 'Obdobie',
	created: (date: string, time: string) => `Vytvorené ${date} o ${time}.`,
	nothing: {
		title: 'Zatiaľ nie je čo zhrnúť',
		body: 'Keď budete pár dní zapisovať kŕmenie, spánok a plienky, nájdeš tu priemery za posledných 7 alebo 14 dní, merania, teploty a lieky. Pred kontrolou ju uložíš ako PDF alebo pošleš pediatrovi.'
	},
	noEntries: 'Bez záznamov v tomto období',
	range: (from: string, to: string) => `${from} – ${to}`,
	sameEveryDay: 'každý deň rovnako',
	feed: {
		gapFrom: 'od začiatku po začiatok',
		notAFeed: 'nie je kŕmenie',
		topUp: 'Dokrmenie do hodiny od začiatku sa počíta k tomu istému kŕmeniu.'
	},
	sleep: {
		night: 'V noci',
		day: 'Cez deň',
		longestFrom: (start: string, running: boolean) => `od ${start}${running ? ', prebieha' : ''}`
	},
	diaper: {
		title: 'Plienky',
		flaggedOnHome: 'Orámované farby aplikácia ukazuje aj na Domove.'
	},
	growth: {
		gainPerWeek: (gain: string) => `${gain} / týždeň`,
		gainSince: (date: string) => `od merania ${date}`,
		noMeasurement: 'Zatiaľ žiadne meranie',
		inPeriod: 'Merania v tomto období',
		head: (value: string) => `hlava ${value}`
	},
	temp: {
		none: 'Bez merania v tomto období'
	},
	vitaminMeds: 'Vitamín D a lieky',
	notes: {
		title: 'Poznámky',
		none: 'Žiadne poznámky'
	},
	days: {
		title: 'Po dňoch',
		day: 'Deň',
		feeds: 'Kŕmenia',
		sleepHours: 'Spánok h',
		wet: 'Mokré',
		dirty: 'Pokakané',
		todayUntil: (time: string) => `dnes do ${time}`
	}
} satisfies Shape<typeof en>;
