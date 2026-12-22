import type { feedSettings as en } from '../en/feedSettings';
import type { Shape } from '../shape';

export const feedSettings = {
	limit: {
		title: 'Budenie na kŕmenie',
		toggle: 'Budiť na kŕmenie',
		hintRequired: 'kým nie je potvrdená pôrodná váha, najviac 3:00 h',
		hintOn: 'najneskôr po tomto čase od začiatku kŕmenia',
		hintOff: 'spánok sú len stopky',
		day: 'Cez deň',
		night: 'V noci',
		off: 'vypnuté',
		notYet: (set: string) => `zatiaľ, nastavené ${set}`,
		withinRange: '✓ v norme',
		aboveRecommended: (recommended: string) => `nad odporúčaním ${recommended}`,
		noWake: 'nebudiť',
		sameAsDay: 'ako cez deň',
		noLimit: 'bez limitu',
		own: 'vlastný',
		editNight: 'Upraviť noc bábätka',
		nightDiffers: 'V noci inak',
		nightSame: (gap: string) => `teraz ${gap} h cez deň aj v noci`,
		nightOwn: 'noc má vlastný odstup',
		babyNight: 'Noc bábätka',
		babyNightHint: 'nočný spánok a nočný limit',
		meaning: 'Čo to znamená',
		dayExample: (feed: string, latest: string) => `Kŕmenie o ${feed} → najneskôr ${latest}`,
		nightExample: (feed: string, latest: string) => `Kŕmenie o ${feed}, spí → najneskôr ${latest}`,
		nightNoWake: 'Zaspí v noci → nebudí sa',
		offNote:
			'Bez limitu: žiadne „najneskôr“, žiadne budenie ani pripomienky kŕmenia. Spánok sú len stopky.',
		footer:
			'Aplikácia navrhne budenie na konci posledného celého spánkového cyklu pred limitom. Odstup sa ráta od začiatku posledného kŕmenia. Nočný platí pre spánok, ktorý začal v noci. Orientačné, nie lekárska rada, platí to, čo povedal pediater.',
		sheetDay: 'Max. odstup cez deň',
		sheetNight: 'Max. odstup v noci',
		noLimitNoWake: 'Bez limitu, nebudiť',
		recommendedNow: 'Odporúčanie teraz:',
		atMost: (gap: string) => `najviac ${gap} h`,
		nightNote: (hours: string) =>
			`Platí pre spánok, ktorý začal v nočných hodinách (${hours}), a kým je hore, pre kŕmenie začaté v noci. Spánok, ktorý začal ešte cez deň, sa riadi denným limitom, aj keď pretiahne do noci.`,
		nightRequired:
			'Kým nie je potvrdená pôrodná váha (pri nízkej pôrodnej váhe aj súhlas pediatra), platí najviac 3 h cez deň aj v noci. Uvoľní sa najskôr od 14. dňa: v Profile bábätka musí byť zadaná pôrodná váha a v Raste váženie, ktoré ju dosiahne. Potom sa to potvrdí na Domove.',
		nightLonger: 'Dlhší nočný odstup je vaša voľba po dohode s pediatrom.',
		firstStage:
			'Kým nedobehne pôrodnú váhu, ostáva limit 3 h. Mayo Clinic spomína hranicu 4 h, dlhší odstup preberte s pediatrom.',
		later:
			'Po dobehnutí pôrodnej váhy už budenie na kŕmenie nie je odporúčanie, len vaša voľba. Preberte to s pediatrom.',
		proposal: (hours: string) => ({
			before: 'Podľa posledných 14 dní spáva v noci ',
			bold: hours,
			after: '.'
		}),
		useProposal: 'Použiť',
		nightFrom: 'Noc od',
		nightTo: 'Noc do',
		hoursNote:
			'Kedy má bábätko noc: tieni sa v grafoch, spánok sa v nej ráta ako nočný a platí pre ňu nočný odstup kŕmenia. Nočný vzhľad ide podľa nej, kým si vo Vzhľade nenastavíš vlastné hodiny.'
	},
	wake: {
		title: 'Vlastné budenie',
		lowBirthWeight: 'Nízka pôrodná váha',
		napCap: 'Najdlhšie zdriemnutie',
		morning: 'Ranné budenie',
		off: 'Vypnuté',
		offShort: 'Vyp',
		napCapHint: 'platí, keď je budenie na kŕmenie vypnuté',
		morningHint: 'platí, keď sa v noci nebudí na kŕmenie',
		note: 'Nepovinné a len vaše čísla: spánková karta potom ukáže okno na budenie pred týmto časom. Kým spánok stráži limit kŕmenia, budí sa podľa limitu a tieto čísla sa nepoužijú. Aplikácia sama žiadny strop spánku neodporúča.',
		released: 'Pediater povolil nebudiť',
		yes: 'Áno',
		no: 'Nie',
		releasedHint: 'pôrodná váha pod 2 500 g',
		lowNote:
			'Pri pôrodnej váhe pod 2 500 g ostáva limit najviac 3 h cez deň aj v noci, kým to pediater neuvoľní.',
		releasedQuestion:
			'Povedal vám pediater, že bábätko už netreba budiť na kŕmenie? Kým nie, aplikácia drží limit najviac 3 h.',
		notYet: 'Ešte nie',
		yesReleased: 'Áno, povolil',
		napCapNote:
			'Zdriemnutie dlhšie ako toto chcete ukončiť. Karta spánku ukáže okno na konci posledného celého cyklu pred týmto časom. Platí, len keď je budenie na kŕmenie vypnuté; inak sa budí podľa limitu.',
		morningNote:
			'Ráno chcete začať deň najneskôr o tomto čase. Karta nočného spánku ukáže okno na budenie pred ním. Platí, len keď sa v noci nebudí na kŕmenie (budenie vypnuté, alebo noc „nebudiť“); inak sa budí podľa limitu.'
	}
} satisfies Shape<typeof en>;
