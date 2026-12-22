import type { family as en } from '../en/family';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const family = {
	roles: {
		parent: 'Zapisuje, nastavuje, pozýva a zdieľa. Najviac dvaja.',
		carer: 'Zapisuje a upravuje záznamy. Bez nastavení, exportu a pozývania.',
		viewer: 'Vidí všetko naživo, nič nezapisuje. Napríklad starí rodičia.'
	},
	me: (name: string) => `${name} (ty)`,
	edit: 'upraviť',
	limits: (parents: number, others: number) =>
		`V rodine môžu byť najviac ${parents} ${pluralSk(parents, 'rodič', 'rodičia', 'rodičov')} a ${others} ${pluralSk(others, 'ďalší', 'ďalší', 'ďalších')} (opatrovatelia a tí, čo len pozerajú).`,
	demoTitle: 'Ukážka: pozri sa ako',
	demoNote: 'Len v ukážke: prepne, čo vidí a môže robiť daná rola. Pozvánky potrebujú prihlásenie.',
	invite: {
		title: 'Pozvánka',
		button: 'Pozvať do rodiny',
		creating: 'Vytváram pozvánku…',
		linkNote:
			'Pošli tento odkaz len tomu, koho pozývaš. Funguje raz, do 7 dní, a dá rolu z pozvánky.',
		copy: 'Kopírovať',
		notInDemo: 'V ukážkovom režime sa pozývať nedá.',
		sheetTitle: 'Koho pozývaš?',
		full: 'Plný počet, najprv niekoho odober.',
		shareText: (role: string, name: string) => `Pozvánka (${role}), ${name}:`,
		offline: 'Na pozvánku treba internet. Pripoj sa a skús znova.',
		failed: 'Pozvánku sa nepodarilo vytvoriť'
	},
	member: {
		roleFailed: 'Rolu sa nepodarilo zmeniť',
		removed: (name: string) => `${name} už nemá prístup`,
		removeFailed: 'Nepodarilo sa odobrať',
		confirm: (name: string) => ({
			before: 'Odobrať ',
			bold: name,
			after:
				' z rodiny? Hneď stratí prístup k záznamom. Záznamy, ktoré zapísal(a), ostávajú. Vrátiť sa dá len novou pozvánkou.'
		}),
		remove: 'Odobrať',
		keep: 'Nechať',
		removeFromFamily: 'Odobrať z rodiny',
		removeNote: 'Záznamy, ktoré zapísal(a), ostávajú. Vrátiť sa dá len novou pozvánkou.'
	},
	link: {
		title: 'Odkaz na správu',
		create: 'Vytvoriť odkaz pre lekára alebo rodinu',
		copied: 'Odkaz skopírovaný',
		copyFallback: 'Odkaz je vytvorený, skopíruj ho zo zoznamu',
		copy: 'Kopírovať odkaz',
		revoke: 'Zrušiť odkaz',
		days: (n: number) => `${n} ${pluralSk(n, 'deň', 'dni', 'dní')}`,
		allTopics: 'všetko',
		createdOn: (date: string) => `z ${date}`,
		expired: 'vypršal',
		validUntil: (date: string) => `platí do ${date}`,
		note: 'Kto má odkaz, vidí správu bez prihlásenia: kópiu údajov z chvíle vytvorenia, nie živý prístup. Odkaz vyprší sám a dá sa kedykoľvek zrušiť. Kto má sledovať priebežne, pozvi ho ako „Len pozerá“.',
		parentsOnly: 'Pozývať a zdieľať môžu rodičia.',
		shareTitle: (name: string) => `Správa: ${name}`,
		offline: 'Na odkaz treba internet. Pripoj sa a skús znova.',
		failed: 'Odkaz sa nepodarilo vytvoriť',
		revoked: 'Odkaz zrušený',
		revokeFailed: 'Odkaz sa nepodarilo zrušiť',
		revokeTitle: 'Zrušiť odkaz?',
		revokeBody: (date: string) =>
			`Kto má odkaz na správu z ${date}, už ju neotvorí. Obnoviť ho nejde, dá sa len vytvoriť nový.`,
		keepValid: 'Nechať platiť',
		period: 'Obdobie',
		contents: 'Čo v nej bude',
		valid: 'Platí',
		creating: 'Vytváram…',
		createAndSend: 'Vytvoriť a poslať odkaz',
		sheetNote:
			'Do odkazu sa skopírujú len zvolené témy za zvolené obdobie. Meno a dátum narodenia sú v správe vždy.'
	}
} satisfies Shape<typeof en>;
