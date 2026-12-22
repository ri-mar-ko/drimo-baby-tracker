import type { sheets as en } from '../en/sheets';
import type { Shape } from '../shape';

export const sheets = {
	when: 'Kedy',
	measure: {
		weight: 'Váha',
		length: 'Dĺžka',
		head: 'Obvod hlavy',
		optional: 'nepovinné'
	},
	diaper: {
		pale: 'Bledá alebo biela stolica môže byť dôvod zavolať pediatrovi.',
		blood: 'Krv v stolici môže byť dôvod zavolať pediatrovi.',
		meconiumLate:
			'Smolka býva len v prvých dňoch. Čierna stolica neskôr môže byť dôvod zavolať pediatrovi.',
		oneTap: 'Jedno ťuknutie uloží záznam. Ak to bolo skôr, najprv zvoľ čas.'
	},
	extra: {
		feverUnder3Months: 'Do 3 mesiacov je 38 °C a viac dôvod hneď volať lekára alebo pohotovosť.',
		fever: 'Zvýšená teplota. Ak máš obavy, zavolaj pediatrovi.',
		notePlaceholder: 'Napr. pediater: všetko v poriadku'
	},
	feed: {
		less: 'Menej o 10 ml',
		more: 'Viac o 10 ml',
		since: (at: string) => `od ${at}`,
		tapSide: 'Ťukni na stranu a spustia sa stopky. Ťuknutím na druhú stranu prepneš.',
		pumpSide: 'Strana (nepovinné)',
		pumpNote: 'Odsávanie sa nepočíta ako kŕmenie a neposúva limit.'
	},
	meal: {
		foods: 'Čo jedlo',
		foodsPlaceholder: 'napr. mrkva, zemiak',
		newFood: 'Nové jedlo',
		firstTime: 'prvýkrát',
		reaction: 'Reakcia',
		reactionPlaceholder: 'nepovinné, napr. vyrážka okolo úst',
		note: 'Len záznam, bez množstiev a bez cieľov. Čo a kedy ponúkať, preberte s pediatrom; pri opuchu, sťaženom dýchaní alebo opakovanom vracaní po jedle volajte lekára hneď.'
	},
	medicine: {
		name: 'Názov',
		namePlaceholder: 'Názov lieku',
		dose: 'Dávka',
		dosePlaceholder: 'nepovinné, napr. 2,5 ml',
		note: 'Len záznam. Liek a dávku vždy podľa lekára alebo príbalového letáka.'
	},
	tummy: {
		mobile: 'Bábätko sa už pretáča alebo lezie: denný cieľ nie je, hra na zemi sa len zapisuje.',
		ageHint: (hint: string) => ({
			before: 'Odporúčanie pre vek: ',
			bold: hint,
			after: ', vždy hore a pod dozorom.'
		}),
		mobileToggle: 'Už sa pretáča alebo lezie',
		noTarget: 'bez denného cieľa'
	},
	visit: {
		notePlaceholder: 'Čo povedal lekár, čo sledovať, kedy prísť znova',
		weightSavedAs: (grams: number) => `Váha sa uloží ako ${grams} g.`,
		alsoGrowth: 'Váha a dĺžka sa zapíšu aj do Rastu.'
	}
} satisfies Shape<typeof en>;
