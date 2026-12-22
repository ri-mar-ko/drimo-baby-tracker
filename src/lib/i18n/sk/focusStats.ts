import type { focusStats as en } from '../en/focusStats';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const focusStats = {
	same: '→ rovnako',
	versus: {
		yesterdayByNow: (change: string) => `${change} oproti včerajšku do tejto hodiny`,
		dayBefore: (change: string) => `${change} oproti predošlému dňu`,
		lastWeek: (change: string) => `${change} oproti minulému týždňu`,
		lastMonth: (change: string) => `${change} oproti minulému mesiacu`,
		avg7Days: (change: string) => `${change} oproti priemeru 7 dní`,
		avg4Weeks: (change: string) => `${change} oproti priemeru 4 týždňov`,
		avg3Months: (change: string) => `${change} oproti priemeru 3 mesiacov`
	},
	perDay: (partial: boolean) => (partial ? 'dnes' : 'za deň'),
	avgPerDay: (avg: string, partial: boolean) => `Ø ${avg} ${partial ? 'dnes' : 'za deň'}`,
	fromAt: (day: string, time: string) => `${day ? `${day} ` : ''}od ${time}`,
	sleep: {
		atNight: 'V noci',
		byDay: (dur: string) => `cez deň ${dur}`,
		longestStretch: 'Najdlhší úsek',
		count: 'Počet spánkov',
		avgLength: 'Priem. dĺžka',
		perSleep: 'jedného spánku',
		betweenSleeps: 'medzi spánkami',
		heroSub: (partial: boolean) => (partial ? 'spánku dnes zatiaľ' : 'spánku za deň')
	},
	feed: {
		longestGap: 'Najdlhší odstup',
		nursingToday: 'Dojčenie dnes',
		nursingLength: 'dĺžka dojčenia',
		inPeriod: 'za obdobie',
		heroSub: (partial: boolean) => (partial ? 'kŕmení dnes zatiaľ' : 'kŕmení za deň')
	},
	diaper: {
		minADay: (n: number) => `minimum ${n} za deň`,
		fewerLater: 'po 6. týždni býva menej',
		total: 'Plienok spolu',
		daysUnder: 'Dni pod minimom',
		fewerWet: 'menej cikaní ako minimum',
		heroSubDay: (n: number) => `${n} ${pluralSk(n, 'plienka', 'plienky', 'plienok')} za deň`,
		heroSub: (partial: boolean) =>
			partial ? 'cikanie · kakanie dnes zatiaľ' : 'cikanie · kakanie za deň',
		wet: (change: string) => `mokré ${change}`,
		dirty: (change: string) => `pokakané ${change}`
	},
	tummy: {
		count: 'Počet chvíľok',
		avgSession: 'Priem. chvíľka',
		longestSession: 'Najdlhšia chvíľka',
		target: 'Cieľ pre vek',
		targetSub: 'za deň, v krátkych chvíľkach',
		daysMet: 'Dni so splneným cieľom',
		heroSub: (partial: boolean, target: number | null) =>
			`${partial ? 'dnes zatiaľ' : 'za deň'}${target === null ? '' : ` · cieľ ${target} min`}`
	}
} satisfies Shape<typeof en>;
