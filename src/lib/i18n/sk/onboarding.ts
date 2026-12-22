import type { onboarding as en } from '../en/onboarding';
import type { Shape } from '../shape';

export const onboarding = {
	login: {
		title: 'Spánok, kŕmenie a plienky na jednom mieste',
		lead: 'Zapisujte spolu z oboch telefónov. Všetko sa synchronizuje aj bez internetu.',
		signIn: 'Prihlásiť sa cez Google',
		signingIn: 'Prihlasujem…',
		demo: 'Vyskúšať s ukážkovými dátami',
		noSignIn:
			'Táto kópia nemá nastavené prihlásenie, preto beží len s ukážkovými dátami. Čo zadáš, ostáva v tomto telefóne.',
		source: 'Rozbehni si ju pre svoju rodinu'
	},
	signedInAs: (email: string) => ({ before: 'Prihlásený ako ', bold: email, after: '' }),
	changeAccount: 'Zmeniť účet',
	hello: (name: string) => `Ahoj, ${name}`,
	invite: {
		title: 'Pozvánka do rodiny',
		lead: 'Pridáš sa k spoločnému priestoru a uvidíš všetky záznamy v reálnom čase.',
		yourRole: 'Tvoja rola:',
		roleNote: {
			parent: 'zapisuješ a nastavuješ všetko',
			carer: 'zapisuješ a upravuješ záznamy',
			viewer: 'vidíš záznamy, nezapisuješ'
		},
		join: 'Pridať sa',
		joining: 'Pridávam…',
		createInstead: 'Radšej vytvoriť nový priestor',
		offline: 'Na pridanie do rodiny treba internet. Pripoj sa a skús znova.'
	},
	loadFailed: {
		title: 'Účet sa nenačítal',
		note: 'Ak už patríš do rodiny, otvorí sa, keď sa účet načíta. Novú rodinu zatiaľ nevytváraj.',
		retry: 'Skúsiť znova',
		loading: 'Načítavam…'
	},
	started: {
		title: 'Popros o pozvánku',
		text: 'Táto kópia Drimo už svoju rodinu má. Popros rodiča, nech ti pošle pozvánku (Profil → Rodina a zdieľanie), a otvor odkaz na tomto telefóne.'
	},
	baby: {
		title: 'Kto je tu nový?',
		inviteHint:
			'Ak už partner/ka priestor vytvoril/a, nechaj si poslať pozvánku (Profil → Rodina a zdieľanie) a otvor odkaz.',
		name: 'Meno',
		namePlaceholder: 'Napíš meno',
		birthDate: 'Dátum narodenia',
		pickDate: 'vybrať',
		sex: 'Pohlavie',
		boy: 'Chlapec',
		girl: 'Dievča',
		birthWeight: 'Pôrodná váha',
		optional: 'nepovinné',
		weightHint: 'v gramoch, napr. 3450',
		next: 'Ďalej'
	},
	feeding: {
		title: 'Ako sa kŕmi?',
		breast: 'Dojčenie',
		formula: 'Umelé mlieko',
		mixed: 'Oboje',
		limitTitle: 'Strážiť odstup kŕmenia?',
		limitAll: 'Stále',
		limitDay: 'Len cez deň',
		limitOff: 'Bez limitu',
		limitNote:
			'S limitom aplikácia ukáže, dokedy kŕmiť a kedy budiť. Bez neho je spánok len stopky. Predvolené je to, čo je v tomto veku bežné; zmeníš to kedykoľvek.',
		gapTitle: 'Najdlhší odstup kŕmenia',
		gapNote:
			'Ráta sa od začiatku kŕmenia, podľa neho aplikácia navrhne budenie. Kým bábätko nedobehne pôrodnú váhu, najviac 3 h. Zmeníš to neskôr v Kŕmenie a budenie, vždy to preber s pediatrom.',
		regainedTitle: (name: string) => `Je ${name} späť na pôrodnej váhe?`,
		yes: 'Áno',
		notYet: 'Ešte nie',
		regainedNote: 'Kým nie, aplikácia ráta s budením aj v noci.',
		start: 'Začať',
		creating: 'Vytváram…',
		back: 'Späť',
		offline: 'Na vytvorenie rodiny treba internet. Pripoj sa a skús znova.'
	}
} satisfies Shape<typeof en>;
