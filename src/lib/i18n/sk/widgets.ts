import type { Side } from '../../types';
import type { widgets as en } from '../en/widgets';
import { g, pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const widgets = {
	titles: {
		diaper: 'Plienky',
		tummy: 'Bruško',
		daily: 'Denne',
		other: 'Ostatné'
	},
	nothingYet: 'Zatiaľ nič',
	noEntries: 'bez záznamov',
	noEntry: 'bez záznamu',
	noEntryToday: 'dnes bez záznamu',
	ago: (span: string) => `pred ${span}`,
	inSpan: (span: string) => `o ${span}`,
	sleep: {
		awakeFor: (span: string) => `Hore ${span}`,
		naps: (n: number, longestNight: string | null) =>
			`${n} ${pluralSk(n, 'zdriemnutie', 'zdriemnutia', 'zdriemnutí')}${longestNight ? ` · v noci najdlhšie ${longestNight}` : ''}`,
		longest: (span: string) => `najdlhšie ${span}`,
		tapWhenAsleep: 'keď zaspí, ťukni na tlačidlo',
		since: (day: string | null, at: string, slept: string) =>
			`od ${day ? `${day} ` : ''}${at} · ${g('spal', 'spala')} ${slept}`,
		get sleptToday() {
			return g('dnes spal', 'dnes spala');
		},
		get startNow() {
			return g('Zaspal teraz', 'Zaspala teraz');
		},
		wakeIfAsleepNow: 'Ak zaspí teraz, budiť',
		wakeRightAway: 'hneď',
		bedtimeAround: 'Večer zaspáva okolo',
		asleepAround: 'Zvyčajne zaspáva okolo'
	},
	feed: {
		bottleAmount: (ml: number) => `fľaša ${ml} ml`,
		mixedAmount: (breast: string, ml: number) => `dojčenie ${breast} · fľaša ${ml} ml`,
		breastAmount: (breast: string) => `dojčenie ${breast}`,
		bottleHint: 'fľašu zapíšeš tlačidlom nižšie',
		breastHint: 'ťukni na prs, ktorým začínaš',
		todayBottle: 'dnes fľaša',
		todayMixed: (ml: number) => `dnes · fľaša ${ml} ml`,
		todayBreast: 'dnes dojčenie',
		timeToFeed: 'Už je čas kŕmiť',
		limitWas: (at: string) => `limit bol ${at}`,
		topUpFrom: (at: string) => `od ${at} (s dokrmením)`,
		feedBy: 'Kŕmiť najneskôr',
		startSide: (side: Side, next: boolean) =>
			`Začať dojčenie, ${side === 'L' ? 'ľavý' : 'pravý'} prs${next ? ' (na rade)' : ''}`,
		addBottle: (lastMl: number | null) => `Pridať fľašu${lastMl ? `, naposledy ${lastMl} ml` : ''}`,
		bottleMl: (ml: number) => `Fľaša ${ml} ml`
	},
	diaper: {
		count: (n: number) => `${n} ${pluralSk(n, 'plienka', 'plienky', 'plienok')}`,
		todayCount: (n: number) => `dnes · ${n} ${pluralSk(n, 'plienka', 'plienky', 'plienok')}`,
		oneTap: 'zapíšeš jedným ťuknutím',
		wetMin: (n: number) => `aspoň ${n} ${pluralSk(n, 'mokrá', 'mokré', 'mokrých')} za deň`,
		logged: (kind: string) => `Plienka: ${kind}`,
		logNow: (kind: string) => `${kind} teraz`
	},
	tummy: {
		times: (n: number, today: boolean) => `${n}×${today ? ' dnes' : ''}`,
		timesNoTarget: (n: number, today: boolean) => `${n}×${today ? ' dnes' : ''}, bez denného cieľa`,
		floorPlay: 'voľná hra na zemi',
		startNow: 'Začať pasenie koníkov teraz'
	},
	growth: {
		titleOn: (date: string) => `Rast · ${date}`,
		birthWeight: 'pôrodná váha',
		addFirst: 'pridaj prvé meranie',
		weighed: (when: string) => `vážené ${when}`,
		daysAgo: (n: number) => `pred ${n} dňami`,
		lengthHead: 'dĺžka · obvod hlavy',
		length: 'dĺžka',
		head: 'obvod hlavy',
		lastWeighed: 'posledné váženie',
		measure: 'Meranie'
	},
	meal: {
		tapToLog: 'ťukni a zapíš jedlo'
	},
	daily: {
		add: 'Pridať',
		notYet: 'ešte nie',
		doneOf: (done: number, total: number) => `${done} z ${total}`,
		ownItem: 'vlastná denná položka',
		givenAt: (at: string) => `podané o ${at}`,
		logNow: (name: string) => `Zapísať teraz: ${name}`,
		edit: (name: string, at: string) => `${name}, podané o ${at}. Upraviť záznam`,
		open: 'Denné položky: otvoriť zoznam'
	},
	other: {
		examples: 'kúpanie, lieky, teplota, vitamín D',
		heading: (today: boolean) => `Ostatné${today ? ' dnes' : ''}`
	},
	unused: {
		before: '',
		after: ' ste dva týždne nezapisovali. Skryť z Domova?',
		keep: 'Nechať',
		hide: 'Skryť',
		hidden: (title: string) => `${title}: skryté`
	},
	arrange: {
		help: 'Ťahaj za úchyt, − skryje, + vráti. Platí len pre tento telefón.',
		edit: 'Upraviť Domov',
		reset: 'Pôvodné poradie',
		done: 'Hotovo',
		show: (title: string) => `Zobraziť ${title}`,
		hide: (title: string) => `Skryť ${title}`,
		move: (title: string) => `Presunúť ${title}`
	}
} satisfies Shape<typeof en>;
