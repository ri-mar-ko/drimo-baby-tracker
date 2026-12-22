import type { home as en } from '../en/home';
import { g, pluralSk } from '../grammar';
import type { Shape } from '../shape';

const days = (n: number) => `${n} ${pluralSk(n, 'deň', 'dni', 'dní')}`;

export const home = {
	gotIt: 'Rozumiem',
	age: {
		aria: (name: string, age: string) =>
			`${name}, vek ${age}. Zobraziť vek v dňoch, týždňoch a mesiacoch`,
		title: (name: string) => `${name}: vek`,
		inDays: 'V dňoch',
		inWeeks: 'V týždňoch',
		inMonths: 'V mesiacoch',
		current: 'Prebieha',
		get born() {
			return g('Narodený', 'Narodená');
		},
		days,
		weeks: (w: number, d: number) =>
			`${w} ${pluralSk(w, 'týždeň', 'týždne', 'týždňov')}${d ? ` a ${days(d)}` : ''}`,
		months: (m: number, d: number) =>
			m
				? `${m} ${pluralSk(m, 'mesiac', 'mesiace', 'mesiacov')}${d ? ` a ${days(d)}` : ''}`
				: 'menej ako mesiac',
		running: (day: number, week: number, month: number) =>
			`${day}.\u00a0deň · ${week}.\u00a0týždeň · ${month}.\u00a0mesiac`
	},
	alerts: {
		dismiss: 'Skryť upozornenie'
	},
	daily: {
		pastDay: 'bez záznamu · ťukni a doplň',
		reminderAt: (at: string) => `pripomienka o ${at}`,
		tapToLog: 'ťukni a zapíše sa',
		remove: (name: string) => `Odstrániť ${name} z denných položiek`,
		namePlaceholder: 'Názov, napr. probiotiká',
		dosePlaceholder: 'Množstvo, napr. 5 kvapiek (nepovinné)',
		reminder: 'Pripomienka (nepovinné)',
		noReminder: 'Nie',
		add: 'Pridať',
		addOwn: 'Pridať vlastnú položku',
		note: 'Len váš zoznam a záznam, že bolo podané. Čo a koľko podávať, určuje lekár. Pripomienky prídu na telefóny so zapnutými upozorneniami.'
	},
	firstSteps: {
		welcome: 'Vitaj!',
		startFormula: {
			before: 'Spánok spustíš tlačidlom\u00a0',
			after: ', fľašu tlačidlom pri kŕmení.'
		},
		start: { before: 'Spánok a dojčenie spustíš tlačidlom\u00a0', after: '.' },
		rest: { before: 'Plienka je jedno ťuknutie, všetko ostatné nájdeš pod ', after: '.' },
		invite: 'Pozvať partnera / partnerku'
	},
	offers: {
		meal: 'Začínate s príkrmami? Jedlo sa dá zapisovať: čo jedlo, nové jedlo, reakcia. Bez cieľov a množstiev.',
		mealYes: 'Zapnúť Jedlo',
		notNow: 'Teraz nie',
		mobile:
			'Pretáča sa už alebo lezie? Potom pasenie koníkov nemá denný cieľ, hra na zemi sa len zapisuje.',
		mobileYes: 'Áno, už áno',
		notYet: 'Ešte nie'
	},
	stage: {
		now: (name: string, n: number, stage: string) => `${name} je teraz v etape ${n}: ${stage}`,
		get weightBack() {
			return g(
				'Dobehol pôrodnú váhu. V noci ho podľa odporúčaní už netreba budiť.',
				'Dobehla pôrodnú váhu. V noci ju podľa odporúčaní už netreba budiť.'
			);
		},
		dayLimit: 'Limit môže platiť len cez deň: v noci sa potom nebudí a nič nepripomína.',
		dayLimitAccept: 'Nebudiť v noci',
		offLimit:
			'Limit kŕmenia sa dá vypnúť: žiadne „najneskôr“ ani budenie, kŕmenie sa riadi jedlami.',
		offLimitAccept: 'Vypnúť limit',
		ownLimits: 'Tvoje limity sa samé nezmenia. Vždy to prebrať s pediatrom.',
		keepLimit: 'Nechať limit',
		seePlan: 'Pozrieť plán'
	}
} satisfies Shape<typeof en>;
