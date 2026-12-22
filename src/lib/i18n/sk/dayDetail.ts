import type { dayDetail as en, Judged, NightStretch, Over } from '../en/dayDetail';
import { g, pluralSk } from '../grammar';
import type { Shape } from '../shape';
import type { Sex } from '../../types';

const limitAfterOver = (own: boolean, value: string) =>
	`${own ? 'váš limit' : 'limit'}${value ? ` ${value}` : ''}`;

export const dayDetail = {
	same: '→ rovnako',
	versus: {
		yesterdayNow: (change: string) => `${change} oproti včera o tomto čase`,
		dayBefore: (change: string) => `${change} oproti predošlému dňu`,
		yesterday: (change: string) => `${change} oproti včera`,
		previous: (change: string) => `${change} oproti predošlému`,
		nightBefore: (change: string) => `${change} oproti predošlej noci`
	},
	ago: {
		now: 'teraz',
		span: (span: string) => `pred ${span}`,
		hours: (h: number) => `pred ${h} h`,
		days: (n: number) => `pred ${n} dňami`
	},
	longSpan: (days: number, hours: number) =>
		`${days} ${pluralSk(days, 'deň', 'dni', 'dní')}${hours ? ` ${hours} h` : ''}`,
	from: (time: string) => `od ${time}`,
	sleep: {
		asleepSince: 'Spí od',
		usuallyLasts: 'Zvyčajne trvá',
		until: (time: string) => `do ${time}`,
		awakeSince: 'Hore od',
		lastSleep: 'Posledný spánok',
		usuallyAwake: 'Zvyčajne býva hore',
		bedtimeAround: 'Večer zaspáva okolo',
		napAround: 'Zaspáva okolo',
		nightStretch: ({ nights, avg, max, which }: NightStretch) =>
			`Najdlhší úsek za posledných ${nights} nocí priemerne ${avg}, najviac ${max} (${which}).`,
		lastNight: 'túto noc',
		nightBefore: (day: string) => `noc na ${day}`,
		naps: 'Zdriemnutia',
		napsTotal: (dur: string) => `spolu ${dur}`,
		usually: (dur: string) => `zvyčajne ${dur}`,
		sleeps: 'Spánky',
		average: (dur: string) => `priemerne ${dur}`,
		last24h: 'Za posledných 24 h',
		band: (from: number, to: number) => `v tomto veku býva ${from}–${to} h`,
		bedtime: 'Večerné zaspatie',
		longestNight: 'Najdlhší úsek noci',
		longestSleep: 'Najdlhší spánok',
		longestAwake: 'Najdlhšie hore',
		stillAwake: (time: string) => `od ${time}, ešte hore`
	},
	feed: {
		nursingSince: 'Dojčí sa od',
		lastFeed: 'Posledné kŕmenie',
		took: 'Trvalo',
		sides: (left: number, right: number) => `Ľ ${left} · P ${right} min`,
		left: 'ľavý',
		right: 'pravý',
		next: 'Na rade',
		leftBreast: 'Ľavý prs',
		rightBreast: 'Pravý prs',
		timeToFeed: 'Už je čas kŕmiť',
		limitWas: 'limit bol',
		feedBy: 'Kŕmiť najneskôr',
		in: (span: string) => `o ${span}`,
		story: {
			title: 'Noc a deň',
			hint: (from: string, to: string) => `noc ${from} – ${to}`,
			longestNightGap: 'najdlhší odstup v noci',
			atNight: 'v noci',
			byDay: 'cez deň',
			allWithin: ({ today, own, value }: Judged) =>
				`Všetky odstupy ${today ? 'dnes' : 'v ten deň'} boli do ${own ? 'vášho limitu' : 'limitu'}${value ? ` ${value}` : ''}.`,
			over: ({ n, today, own, value, span, from, to }: Over) =>
				n === 1
					? `Nad ${limitAfterOver(own, value)} bol ${today ? 'dnes' : 'v ten deň'} 1 odstup: ${span} (${from} – ${to}).`
					: `Nad ${limitAfterOver(own, value)} ${pluralSk(n, 'bol', 'boli', 'bolo')} ${today ? 'dnes' : 'v ten deň'} ${n} ${pluralSk(n, 'odstup', 'odstupy', 'odstupov')}, najdlhší ${span} (${from} – ${to}).`,
			nightsAverage: (nights: number, avg: string) =>
				`Posledných ${nights} nocí priemerne ${avg}× za noc.`,
			last24h: (n: number, band: [number, number] | null) =>
				`Za posledných 24 h: ${n} ${pluralSk(n, 'kŕmenie', 'kŕmenia', 'kŕmení')}.${band ? ` V tomto veku býva bežných ${band[0]}–${band[1]}, každé dieťa je iné.` : ''}`,
			band: (from: number, to: number) =>
				`V tomto veku býva bežných ${from}–${to} kŕmení za 24 h, každé dieťa je iné.`
		},
		even: 'Vyrovnané',
		bothSides: 'obe strany rovnako',
		leftMore: (dur: string) => `Ľavý +${dur}`,
		moreThanRight: 'viac ako pravý',
		rightMore: (dur: string) => `Pravý +${dur}`,
		moreThanLeft: 'viac ako ľavý',
		avgGap: 'Priem. odstup',
		longestFrom: (dur: string, time: string) => `najdlhší ${dur} od ${time}`,
		startToStart: 'od začiatku po začiatok',
		nursingTotal: 'Dojčenie spolu',
		usuallyByNow: (dur: string) => `o tomto čase zvyčajne ${dur}`,
		usuallyADay: (dur: string) => `zvyčajne ${dur} za deň`,
		avgFeed: 'Priem. kŕmenie',
		oneNursing: 'dĺžka jedného dojčenia',
		bottleTotal: 'Fľaša spolu',
		bottles: (n: number, avg: string) => `${n}× · priemerne ${avg}`,
		leftRight: 'Ľavý / pravý',
		sideTimes: (left: string, right: string) => `Ľ ${left} · P ${right}`,
		notAFeed: 'nepočíta sa do kŕmení'
	},
	diaper: {
		lastWet: 'Posledné cikanie',
		lastDirty: 'Posledné kakanie',
		usuallyByNow: (n: string) => `o tomto čase zvyčajne ${n}`,
		minADay: (n: number) => `v tomto veku aspoň ${n} za deň`,
		lastWeek: (n: number) => `${n}× za posledných 7 dní`,
		wet24h: 'Mokré za 24 h',
		min: (n: number) => `v tomto veku aspoň ${n}`,
		longestWithout: 'Najdlhšie bez kakania',
		longestPause: (sex: Sex | undefined) => `${g('jeho', 'jej', sex)} najdlhšia pauza za 14 dní`
	}
} satisfies Shape<typeof en>;
