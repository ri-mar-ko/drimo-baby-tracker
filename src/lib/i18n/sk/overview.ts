import type { overview as en } from '../en/overview';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

const wet = (n: number) => pluralSk(n, 'cikanie', 'cikania', 'cikaní');
const dirty = (n: number) => pluralSk(n, 'kakanie', 'kakania', 'kakaní');

export const overview = {
	backHome: 'Späť domov',
	prevPeriod: 'Predchádzajúce obdobie',
	nextPeriod: 'Ďalšie obdobie',
	now: 'Teraz',
	usually: 'Zvyčajne',
	versusWord: 'oproti',
	more: 'viac o',
	less: 'menej o',
	same: 'rovnako',
	openDay: (date: string) => `Otvoriť deň ${date}`,
	napsChanged: {
		lead: (n: number) =>
			`Posledný týždeň zvyčajne ${n} ${pluralSk(n, 'zdriemnutie', 'zdriemnutia', 'zdriemnutí')} denne,`,
		rest: (n: number) =>
			`týždeň predtým ${n}. Počet zdriemnutí sa s vekom mení; aplikácia podľa toho nič nenastavuje.`
	},
	sleepChart: {
		title: 'Spánok za deň',
		note: (from: number, to: number) =>
			`Bežný rozsah v tomto veku: ${from}–${to} h, len pre orientáciu`,
		night: 'Noc',
		day: 'Deň',
		detail: (total: string, night: string, day: string) => `${total} (noc ${night}, deň ${day})`
	},
	feedChart: {
		title: 'Kŕmenia za deň',
		note: (from: number, to: number) => `Bežne ${from}–${to} za deň`,
		feeds: 'Kŕmenia',
		detail: (feeds: number, nursing: string) => `${feeds}× · dojčenie ${nursing}`
	},
	diaperChart: {
		title: 'Plienky za deň',
		note: (w: number, d: number) => `Minimum: ${w} ${wet(w)}${d ? `, ${d} ${dirty(d)}` : ''}`,
		minWet: (w: number) => `min. ${w} ${wet(w)}`,
		detail: (w: number, d: number) => `cikanie ${w}×, kakanie ${d}×`
	},
	tummyChart: {
		title: 'Pasenie za deň',
		note: (min: number) => `Cieľ ${min} min za deň`,
		series: 'Pasenie',
		target: (min: number) => `cieľ ${min} min`
	},
	patternDetail: (sleep: string, longest: string) => `spánok ${sleep}, najdlhšie ${longest}`,
	stretchChart: {
		title: 'Najdlhší úsek noci',
		series: 'Najdlhší úsek',
		average: 'priemer'
	},
	nursingChart: {
		title: 'Dojčenie za deň',
		note: 'Celkový čas na prsiach',
		series: 'Dojčenie'
	},
	stoolColor: 'Farba stolice',
	sections: { summary: 'Súhrn', numbers: 'Čísla' },
	arrange: {
		edit: 'Upraviť karty',
		title: 'Karty na tejto stránke',
		dayNote:
			'Ťahaj za úchyt, − kartu skryje, + vráti. Platí pre deň, len na tomto telefóne. Týždeň a mesiac majú vlastné.',
		periodNote:
			'Ťahaj za úchyt, − kartu skryje, + vráti. Platí pre týždeň a mesiac, len na tomto telefóne. Deň má vlastné.'
	},
	swipeTip: 'Tip: potiahni graf doľava alebo doprava pre iné obdobie.'
} satisfies Shape<typeof en>;
