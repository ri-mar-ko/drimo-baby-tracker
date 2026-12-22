import type { report as en } from '../en/report';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const report = {
	gainPerWeek: (gain: string) => `${gain} za týždeň`,
	gainOverDays: (gain: string, days: number) =>
		`${gain} za ${days} ${pluralSk(days, 'deň', 'dni', 'dní')}`,
	average: (avg: string) => `Ø ${avg}`,
	averageRange: (avg: string, min: string, max: string) => `Ø ${avg} (${min} – ${max})`,
	vitaminDDays: (days: number, of: number) => `${days} z ${of} ${of === 1 ? 'dňa' : 'dní'}`,
	vitaminDNone: 'bez záznamu',
	basis: {
		empty: 'Za toto obdobie nie sú žiadne záznamy.',
		onlyToday: (until: string) => `Zatiaľ iba dnešok (do ${until}).`,
		averages: (days: number, until: string) =>
			`Priemery z ${days} ${pluralSk(days, 'celého dňa', 'celých dní', 'celých dní')} so záznamami, dnešok (do ${until}) je len v tabuľke.`
	},
	pump: (count: number, ml: number) => `${count}×, spolu ${ml} ml`,
	text: {
		title: (name: string) => `Správa pre lekára: ${name}`,
		born: (date: string, age: string) => `Dátum narodenia ${date}, vek ${age}`,
		period: (range: string, days: string, created: string) =>
			`Obdobie ${range} (${days}), vytvorené ${created}`,
		feedHeading: 'KŔMENIE',
		feedsPerDay: 'Kŕmení za deň',
		breastPerDay: 'Dojčenie za deň',
		bottlePerDay: 'Fľaša za deň',
		pump: 'Odsávanie (nie je kŕmenie)',
		avgGap: 'Priemerný odstup',
		longestGap: 'Najdlhší odstup',
		noEntries: 'Žiadne záznamy',
		sleepHeading: 'SPÁNOK',
		sleepPerDay: 'Spolu za 24 h',
		nightDay: 'V noci / cez deň',
		longestSleep: 'Najdlhší úsek',
		longestSleepValue: (span: string, start: string, running: boolean) =>
			`${span} (${start}${running ? ', prebieha' : ''})`,
		diaperHeading: 'PLIENKY',
		wetPerDay: 'Mokré za deň',
		dirtyPerDay: 'Pokakané za deň',
		stoolColor: 'Farba stolice',
		growthHeading: 'RAST',
		latestWeight: 'Posledná váha',
		gain: 'Prírastok',
		gainSince: (gain: string, since: string) => `${gain} za týždeň (od ${since})`,
		birthWeight: 'Pôrodná váha',
		length: 'Dĺžka',
		head: 'Obvod hlavy',
		measured: (at: string) => `Meranie ${at}`,
		noMeasurements: 'Žiadne merania',
		tempHeading: 'TEPLOTA',
		vitaminMedsHeading: 'VITAMÍN D A LIEKY',
		notesHeading: 'POZNÁMKY',
		daysHeading: 'PO DŇOCH (kŕmenia | spánok h | mokré | pokakané)',
		dayEmpty: 'bez záznamov'
	},
	topics: {
		diaper: 'Plienky',
		notes: 'Poznámky, teplota, lieky'
	}
} satisfies Shape<typeof en>;
