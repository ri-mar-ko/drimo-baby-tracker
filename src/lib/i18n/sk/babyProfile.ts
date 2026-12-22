import type { babyProfile as en } from '../en/babyProfile';
import type { Shape } from '../shape';

export const babyProfile = {
	photo: 'Fotka',
	name: 'Meno',
	birthDate: 'Dátum narodenia',
	sex: 'Pohlavie',
	feeding: 'Kŕmenie',
	birthWeight: 'Pôrodná váha',
	lastWeight: 'Posledná váha',
	add: 'pridať',
	change: 'zmeniť',
	set: 'zadať',
	sexHint: 'pre rastové percentily WHO',
	weight: {
		none: 'zatiaľ bez merania',
		noBirthWeight: 'zadaj pôrodnú váhu',
		above: (grams: string) => `✓ ${grams} g nad pôrodnou`,
		below: (grams: string) => `chýba ${grams} g`
	},
	futureBirthDate: 'Dátum narodenia nemôže byť v budúcnosti',
	sexes: {
		m: 'Chlapec',
		f: 'Dievča'
	},
	feedings: {
		breast: 'Dojčenie',
		formula: 'Umelé mlieko',
		mixed: 'Oboje'
	},
	stage: {
		title: 'Čo to znamená teraz',
		ofAll: (n: number, of: number, name: string) => `Etapa ${n} z ${of} · ${name}`,
		fullPlan: 'Celý plán po 2 roky'
	},
	sheet: {
		namePlaceholder: 'Napíš meno',
		birthWeightLabel: 'Pôrodná váha v gramoch',
		nameNote: 'Ukáže sa v aplikácii aj v správe pre lekára.',
		nameMissing: 'Napíš meno.',
		gramsExample: 'V gramoch, napr. 3450.',
		emptyClears: 'Prázdne pole pôrodnú váhu vymaže.',
		optional: 'Nepovinné, v gramoch.',
		sexNote:
			'Rastové krivky WHO sú zvlášť pre chlapcov a pre dievčatá. Podľa pohlavia sa píše aj zaspal / zaspala.',
		feedingNote: 'Dá sa kedykoľvek zmeniť. Zapísať sa dá vždy dojčenie aj fľaša.'
	},
	avatar: {
		preparing: 'Pripravujem…',
		chooseOther: 'Vybrať inú fotku',
		choose: 'Vybrať fotku',
		failed: 'Túto fotku sa nepodarilo otvoriť, skús inú.',
		orPicture: 'Alebo obrázok',
		initial: 'Začiatočné písmeno',
		remove: 'Odstrániť'
	}
} satisfies Shape<typeof en>;
