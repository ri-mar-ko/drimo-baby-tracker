import type { pages as en } from '../en/pages';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const pages = {
	layout: {
		title: 'Drimo',
		demo: 'Ukážkový režim',
		signIn: 'Prihlásiť sa'
	},
	journal: {
		clearFilter: 'Zrušiť filter',
		filter: 'Filtrovať',
		showOnly: 'Zobraziť len',
		swipeTip: 'Potiahni doľava alebo doprava pre iný deň.'
	},
	join: {
		sameTitle: 'Už si v tejto rodine',
		otherTitle: 'Už máš vlastný priestor',
		sameText: 'Táto pozvánka je do rodiny, v ktorej už si.',
		otherText: 'Ak sa chceš pridať k partnerovi/ke, odhlás sa v menu a otvor odkaz znova.',
		continue: 'Pokračovať'
	},
	profile: {
		editBaby: 'Upraviť profil bábätka',
		born: (date: string) => `nar. ${date}`,
		nothingYet: 'Zatiaľ nič',
		lastMeasurement: 'posledné meranie',
		addFirst: 'pridaj prvé meranie',
		report: 'Správa pre lekára',
		reportText: 'Spánok, kŕmenie, plienky a rast na jednej strane',
		stage: (n: number, total: number) => `Etapa ${n} z ${total}`,
		stageNote: 'Bežné odporúčania podľa veku. Vždy to prebrať s pediatrom.'
	},
	report: {
		back: 'Späť',
		title: 'Správa pre lekára',
		days: (n: number) => `${n} ${pluralSk(n, 'deň', 'dni', 'dní')}`,
		copied: 'Skopírované, vlož to do správy',
		copyFailed: 'Nepodarilo sa skopírovať',
		savePdf: 'Uložiť ako PDF',
		share: 'Zdieľať'
	},
	shared: {
		pageTitle: (name: string) => `Správa · ${name}`,
		title: 'Zdieľaná správa',
		failedTitle: 'Správu sa nepodarilo načítať',
		failedText: 'Skontroluj pripojenie na internet a skús to znova.',
		retry: 'Skúsiť znova',
		goneTitle: 'Odkaz už neplatí',
		goneText: 'Vypršal alebo ho rodičia zrušili. Popros ich o nový.',
		stamp: (date: string, time: string, until: string) =>
			`stav k ${date} ${time} · platí do ${until}`,
		savePdf: 'Uložiť ako PDF',
		copyNote: 'Kópia údajov z času vytvorenia odkazu; novšie záznamy v nej nie sú.'
	},
	error: {
		missingTitle: 'Táto stránka neexistuje',
		missingText: 'Adresa je možno stará alebo je v nej preklep.',
		failedTitle: 'Stránku sa nepodarilo otvoriť',
		failedText: 'Skontroluj pripojenie na internet a skús to znova.',
		home: 'Prejsť na Domov'
	}
} satisfies Shape<typeof en>;
