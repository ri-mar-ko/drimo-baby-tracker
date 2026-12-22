import type { settings as en } from '../en/settings';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const settings = {
	title: 'Nastavenia',
	pages: {
		profile: 'Profil bábätka',
		feeding: 'Kŕmenie a budenie',
		notifications: 'Upozornenia',
		family: 'Rodina a zdieľanie',
		appearance: 'Vzhľad a záznamy',
		data: 'Dáta a export',
		help: 'Pomoc a o aplikácii'
	},
	signOut: 'Odhlásiť sa',
	leaveDemo: 'Ukončiť ukážku a prihlásiť sa',
	parentsOnly: {
		title: 'Len pre rodičov',
		body: (role: string) =>
			`Toto nastavenie mení to, čo vidí celá rodina, preto ho menia rodičia. Tvoja rola: ${role}.`,
		back: 'Späť na Profil'
	},
	data: {
		exportCsv: 'Exportovať CSV',
		csvFileName: (name: string) => `${name}-zaznamy.csv`,
		exportNote: 'Všetky záznamy v jednom súbore, otvoríš ho v Exceli alebo Tabuľkách Google.',
		backup: {
			save: 'Uložiť zálohu',
			fileName: (name: string, day: string) => `${name}-zaloha-${day}.json`,
			restore: 'Obnoviť zo zálohy',
			note: 'Záloha je jeden súbor so všetkými dokončenými záznamami a profilom bábätka. Odlož si ju na bezpečné miesto: vráti záznamy späť a prenesieš ňou rodinu do iného nastavenia.',
			reading: 'Čítam zálohu…',
			notBackup: 'Tento súbor nie je záloha z Drimo',
			newer: 'Táto záloha je z novšej verzie aplikácie. Najprv aplikáciu aktualizuj.',
			offline: 'Na obnovu treba internet. Pripoj sa a skús znova.',
			readFailed: 'Záznamy sa nepodarilo načítať. Skontroluj pripojenie a skús znova.',
			title: 'Obnoviť túto zálohu?',
			file: (name: string, day: string, n: number) =>
				`${name}, uložená ${day}: ${n} ${pluralSk(n, 'záznam', 'záznamy', 'záznamov')}.`,
			span: (from: string, to: string) => `Od ${from} do ${to}.`,
			added: (n: number) =>
				`${pluralSk(n, 'Pridá', 'Pridajú', 'Pridá')} sa ${n} ${pluralSk(n, 'záznam', 'záznamy', 'záznamov')}.`,
			broughtBack: (n: number) =>
				`${pluralSk(n, 'Vráti', 'Vrátia', 'Vráti')} sa ${n} ${pluralSk(n, 'zmazaný záznam', 'zmazané záznamy', 'zmazaných záznamov')}.`,
			kept: (n: number) =>
				`${n} tu už ${pluralSk(n, 'je a ostáva', 'sú a ostávajú', 'je a ostáva')} bez zmeny.`,
			nothing: 'Všetky záznamy z tejto zálohy tu už sú.',
			unreadable: (n: number) =>
				`${n} ${pluralSk(n, 'záznam', 'záznamy', 'záznamov')} zo súboru sa nedá prečítať, preto ${pluralSk(n, 'sa vynechá', 'sa vynechajú', 'sa vynechá')}.`,
			strangers: (names: string[]) =>
				`Záznamy od ľudí, ktorí v tejto rodine nie sú (${names.join(', ')}), sa uložia pod tvojím menom. Ak majú mená ostať, najprv ich pozvi a obnovuj, až keď sa pridajú.`,
			profile: 'Aj profil a nastavenia',
			profileHint:
				'Meno, dátum narodenia, fotka, limit kŕmenia, denné položky a typy záznamov zo zálohy.',
			confirm: 'Obnoviť',
			cancel: 'Teraz nie',
			progress: (done: number, all: number) => `Obnovujem… ${done} z ${all}`,
			done: (n: number) =>
				`${pluralSk(n, 'Obnovený', 'Obnovené', 'Obnovených')} ${n} ${pluralSk(n, 'záznam', 'záznamy', 'záznamov')}`,
			profileDone: 'Profil obnovený',
			failed: 'Obnova sa zastavila. Nič sa nestratilo: skús znova a bude pokračovať.'
		},
		demoTitle: 'Ukážkové dáta',
		demoNote:
			'Nahradí ukážku novými dátami: novorodenec s limitom kŕmenia, staršie bábätko so zdriemnutiami a nocou, alebo rodina, ktorá práve začína.',
		replaceTitle: 'Nahradiť ukážku?',
		replaceBody: (label: string) => ({
			before: 'Všetky záznamy a nastavenia v ukážke sa nahradia ukážkou ',
			bold: `„${label}“`,
			after: '. Vrátiť sa to nedá.'
		}),
		replace: 'Nahradiť',
		keep: 'Nechať tak',
		replaced: (label: string) => `Ukážka: ${label.toLowerCase()}`
	},
	profile: {
		ageGuide: 'Odporúčania pre vek'
	},
	appearance: {
		look: 'Vzhľad',
		types: 'Typy záznamov',
		meal: 'Jedlo (príkrmy)',
		visit: 'Návšteva lekára',
		typesNote: 'Zapnuté typy sa ponúknu pod tlačidlom +.'
	},
	theme: {
		auto: 'Auto',
		light: 'Svetlý',
		dark: 'Nočný',
		ownHours: 'Vlastné hodiny',
		darkLook: 'Nočný vzhľad',
		inBabyNight: 'v noci bábätka',
		noteFixed: 'Stále rovnaký vzhľad.',
		noteOwn:
			'Nočný vzhľad vo vlastných hodinách, napríklad v zime už od piatej. Noc bábätka sa tým nemení. Platí len pre tento telefón.',
		noteAuto: 'Aplikácia stmavne, keď má bábätko noc, aby pri nočnom kŕmení nesvietila.',
		from: 'Od',
		to: 'Do',
		sheetNote:
			'Kedy má aplikácia nočný vzhľad na tomto telefóne. Noc bábätka (spánok a kŕmenie) sa tým nemení.'
	}
} satisfies Shape<typeof en>;
