import type { Flagged, NightChange, periodDetail as en } from '../en/periodDetail';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

const last = (week: boolean) => (week ? 'minulý týždeň' : 'minulý mesiac');

export const periodDetail = {
	versus: (week: boolean, change: string) =>
		`${change} ${week ? 'oproti min. týždňu' : 'oproti min. mesiacu'}`,
	xOfY: (x: number, y: number) => `${x} z ${y}`,
	sleep: {
		title: 'Noci',
		hint: (nights: number) => `priemer z ${nights} nocí`,
		nightSleep: 'spánok v noci',
		longestStretch: 'najdlhší úsek',
		wakeUps: 'prebudenia',
		arrows: (week: boolean) => `Šípky: oproti ${week ? 'minulému týždňu' : 'minulému mesiacu'}.`,
		chartNote: ({ avg, max, day }: { avg: string; max: string; day: string }) =>
			`priemer ${avg} · najviac ${max} (noc na ${day})`,
		chartLongest: (dur: string) => `najdlhší úsek ${dur}`,
		noNight: 'bez záznamu noci',
		naps: 'Zdriemnutia',
		napsADay: (dur: string) => `spolu Ø ${dur} za deň`,
		napLength: 'Dĺžka zdriemnutia',
		fromTo: (from: string, to: string) => `od ${from} do ${to}`,
		bedtime: 'Večer zaspáva',
		morning: 'Ráno sa budí',
		awakeBefore: 'Pred spánkom hore'
	},
	feed: {
		longestNightGap: (dur: string, day: string) => `Najdlhší nočný odstup: ${dur} (noc na ${day}).`,
		nightSimilar: (week: boolean) => `V noci podobne často ako ${last(week)}.`,
		nightChange: ({ amount, fewer, week }: NightChange) =>
			`V noci priemerne o ${amount} kŕmenia ${fewer ? 'menej' : 'viac'} ako ${last(week)}.`,
		allWithin: (own: boolean, value: string) =>
			`Všetky odstupy boli do ${own ? 'vášho limitu' : 'limitu'}${value ? ` ${value}` : ''}.`,
		over: ({ late, of, own, value }: { late: number; of: number; own: boolean; value: string }) =>
			`Nad ${own ? 'váš limit' : 'limit'}${value ? ` ${value}` : ''} ${pluralSk(late, 'bol', 'boli', 'bolo')} ${late} z ${of} ${pluralSk(of, 'odstupu', 'odstupov', 'odstupov')}.`,
		hint: (from: string, to: string) => `priemery · noc ${from} – ${to}`,
		nursingADay: 'Dojčenie za deň',
		nursingAverage: { label: 'Dojčenie za deň', value: (duration: string) => `Ø ${duration}` },
		bottleADay: 'Fľaša za deň',
		bottleEach: (ml: string) => `jedna priemerne ${ml}`,
		longestWhen: (dur: string, when: string) => `najdlhší ${dur} · ${when}`,
		sidesADay: (left: string, right: string) => `za deň Ľ ${left} · P ${right}`,
		pumpNote: 'za obdobie, nie je kŕmenie',
		nightPause: 'Nočná pauza'
	},
	diaper: {
		title: 'Mokré a kakanie',
		hint: (days: number) => `z ${days} zapísaných dní`,
		longestWithout: 'najdlhšie bez kakania',
		daysWithMin: (min: number) => `dni s aspoň ${min} mokrými`,
		daysWithEnough: 'dni s dosť mokrými',
		daysWithPoop: 'dni s kakaním',
		under: ({ min, days, more }: { min: number | null; days: string; more: number }) =>
			`${min ? `Menej ako ${min} mokrých` : 'Pod minimom mokrých'}: ${days}${more > 0 ? ` a ďalšie ${more} ${pluralSk(more, 'deň', 'dni', 'dní')}` : ''}.`,
		flagged: ({ color, day, time }: Flagged) => `${color} stolica ${day} ${time}`,
		flaggedLine: (items: string[]) => `${items.join(', ')}.`,
		wetADay: 'Cikanie za deň',
		dirtyADay: 'Kakanie za deň',
		diapersADay: 'Plienok za deň',
		inPeriod: (n: number) => `spolu ${n} za obdobie`
	}
} satisfies Shape<typeof en>;
