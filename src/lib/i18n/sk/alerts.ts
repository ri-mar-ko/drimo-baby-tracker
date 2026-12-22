import type { alerts as en } from '../en/alerts';
import { g } from '../grammar';
import type { Shape } from '../shape';
import type { Sex } from '../../types';

export const alerts = {
	fever: {
		title: (celsius: string, day: string, time: string) =>
			`Teplota ${celsius} °C ${day ? `${day} ` : ''}o ${time}`,
		under3Months: (highest: boolean) =>
			`${highest ? 'Najvyššie meranie za 24 h. ' : ''}U bábätka do 3 mesiacov je teplota 38 °C a viac dôvod hneď volať lekára alebo pohotovosť.`,
		later: (highest: boolean) =>
			`${highest ? 'Najvyššie meranie za 24 h. ' : ''}Sleduj, ako sa správa, a ponúkaj tekutiny. Ak máš obavy, zavolaj pediatrovi.`
	},
	pale: {
		title: 'Bledá alebo biela stolica',
		text: 'Môže súvisieť s pečeňou. Zavolaj pediatrovi ešte dnes.'
	},
	blood: {
		title: 'Krv v stolici',
		text: 'Zavolaj pediatrovi a povedz, odkedy to vidíš.'
	},
	black: {
		title: 'Čierna stolica po prvých dňoch',
		text: 'Smolka býva len v prvých dňoch. Čierna stolica neskôr môže znamenať krv, zavolaj pediatrovi ešte dnes.'
	},
	wetYesterday: {
		title: 'Včera menej cikania',
		text: ({ wet, target, sex }: { wet: number; target: number; sex: Sex | undefined }) =>
			`Zapísaných ${wet}× z bežných aspoň ${target}×. Ak to pokračuje alebo je ${g('ospalý', 'ospalá', sex)} a málo pije, poraď sa s pediatrom.`
	},
	noWet: {
		title: (span: string) => `Posledné cikanie pred ${span}`,
		text: ({ formula, sex }: { formula: boolean; sex: Sex | undefined }) =>
			`Bežne je mokrá plienka každých pár hodín. Ak je dlhšie ${g('suchý', 'suchá', sex)}, ${formula ? 'ponúkni kŕmenie' : 'ponúkni prsník'} a sleduj ${g('ho', 'ju', sex)}.`
	},
	noDirty: {
		title: ({ span, sex }: { span: string; sex: Sex | undefined }) =>
			`${g('Nekakal', 'Nekakala', sex)} ${span}`,
		text: 'V prvých týždňoch je bežné aspoň 2× denne. Ak to trvá, poraď sa s pediatrom.'
	},
	feedLate: {
		title: (span: string) => `Kŕmenie mešká ${span}`,
		text: 'Od začiatku posledného kŕmenia uplynul dlhší čas ako tvoj limit.'
	},
	regainedTitle: 'Je už späť na pôrodnej váhe?',
	regainedFirst:
		'Posledné meranie je nad prvým meraním, pôrodnú váhu ale aplikácia nepozná. Zadaj ju v profile bábätka a preber to s pediatrom.',
	notRegained: {
		title: 'Ešte pod pôrodnou váhou',
		text: 'Bežne sa dobehne do 2 týždňov. Preber to pri najbližšej kontrole s pediatrom.'
	},
	askWeight: (sex: Sex | undefined) =>
		`Kým aplikácia nevie, že ${g('dobehol', 'dobehla', sex)} pôrodnú váhu, platí limit 3 h aj v noci. Zadaj pôrodnú váhu v profile a zapíš aktuálnu váhu, potom sa ukáže ďalšia etapa. Väčšina detí ju dobehne do 2–3 týždňov, preber to s pediatrom.`
} satisfies Shape<typeof en>;
