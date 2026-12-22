import type { help as en } from '../en/help';
import { g } from '../grammar';
import type { Shape } from '../shape';

export const help = {
	titles: {
		howItWorks: 'Ako to funguje',
		whenToWake: 'Kedy budiť',
		sharing: 'Zdieľanie s partnerom',
		notifications: 'Upozornenia',
		install: 'Inštalácia ako aplikácia',
		offline: 'Bez internetu',
		sources: 'Zdroje',
		privacy: 'Súkromie'
	},
	howItWorks: {
		home: '**Domov** ukazuje, čo sa deje teraz, a má rýchle akcie: ▶ spustí spánok alebo dojčenie, plienka je jedno ťuknutie, všetko ostatné je pod **+**. Ťuknutím na riadok otvoríš jeho prehľad.',
		journal:
			'**Denník** je celý záznam po dňoch. Ťuknutím na záznam ho upravíš alebo vymažeš, tlačidlom pri nadpise ho filtruješ.',
		profile:
			'**Profil** (tretia záložka dole) má rast, správu pre lekára, nastavenia, rodinu a túto stránku.',
		swipe: 'Potiahnutím doľava alebo doprava prejdeš na iný deň.'
	},
	whenToWake: {
		cycles:
			'Spánok má cykly, u bábätka okolo 55–65 min podľa veku. Na konci cyklu je spánok ľahší a budenie jemnejšie.',
		limit:
			'**Limit kŕmenia** je začiatok posledného kŕmenia plus max. odstup z nastavení [Kŕmenie a budenie]. Dokrmenie do hodiny od začiatku patrí k tomu istému kŕmeniu, limit teda neposunie.',
		when: '**Kedy budiť**: koniec posledného celého cyklu pred limitom, ako okno ±10–15 min. Ak sa pred limit nezmestí ani jeden celý cyklus, budíš pri limite. Na karte spánku si môžeš vybrať aj skorší cyklus.',
		learns: (wokeSelf: string) =>
			`Keď po spánku ťukneš **${wokeSelf}**, aplikácia sa učí ${g('jeho', 'jej')} vlastný cyklus. Po aspoň 5 takých prebudeniach za posledné 2 týždne ho začne používať, dovtedy počíta s cyklom podľa veku.`,
		newborn:
			'Prvé 2 týždne a kým nedobehne pôrodnú váhu, je limit najviac 3 h. Keď príde nové obdobie, aplikácia ho oznámi, limit však sama nezmení.',
		caution: 'Je to orientačné. Platí to, čo povedal pediater.'
	},
	sharing: {
		invite:
			'V [Rodina a zdieľanie] vytvoríš pozvánku pre rolu Rodič, Opatrovateľ alebo Len pozerá. Odkaz funguje raz, do 7 dní; kto ho otvorí a prihlási sa účtom Google, vidí to isté a podľa roly aj zapisuje. Posielaj ho len tomu, koho pozývaš.',
		live: 'Záznamy sa hneď ukážu na všetkých telefónoch rodiny a pri každom je vidno, kto ho zapísal.',
		report:
			'Lekárovi alebo príbuzným môžeš poslať aj **odkaz na správu**: kópiu zvolených tém za zvolené obdobie, ktorá sa otvorí bez prihlásenia a sama vyprší.'
	},
	notifications: {
		intro: 'Pripomenú, aj keď je aplikácia zavretá:',
		wake: '**Budenie** počas spánku, pred navrhovaným časom budenia,',
		feed: '**Kŕmenie** pred limitom od začiatku posledného kŕmenia,',
		timer:
			'**Zabudnuté stopky**: kŕmenie pozastavené 15 min, jeden prs 45 min, zdriemnutie 4 h alebo noc 14 h.',
		setup:
			'Zapneš ich v [Upozorneniach]. Každý telefón si nastaví vlastné, aj koľko minút vopred. Upozornenie môže prísť o minútu neskôr.'
	},
	install: {
		steps:
			'V Chrome na Androide ťukni na menu **⋮** a vyber **Pridať na plochu** (alebo **Inštalovať aplikáciu**).',
		after:
			'Aplikácia sa potom otvára z ikony na celú obrazovku a upozornenia fungujú spoľahlivo. Dlhým podržaním ikony sa ukážu skratky Spánok, Kŕmenie a Plienka.'
	},
	offline: {
		body: 'Aplikácia sa otvorí aj bez signálu. Záznamy sa uložia hneď v telefóne a odošlú sa, keď sa pripojenie vráti; potom sa ukážu aj partnerovi.'
	},
	sources: {
		intro: 'Odporúčania v aplikácii vychádzajú z týchto zdrojov:',
		feed: '**Kŕmenie**: AAP (HealthyChildren.org), CDC, CHOP. Limit 3 h pre novorodenca: La Leche League; kedy sa uvoľní (pôrodná váha): Mayo Clinic.',
		sleep:
			'**Spánok**: spánkové cykly Grigg-Damberger 2016 (JCSM), Jenni a kol. 2004, Hammad a kol. 2026 (Sleep); spánok za 24 h NSF, AASM a AAP. Čas hore medzi spánkami (Huckleberry, Sleep Foundation) je bežná prax, nie výskum, preto len orientačne.',
		diapers:
			'**Plienky a upozornenia na Domove**: NHS, Cambridge University Hospitals (NHS), AAP (horúčka do 3 mesiacov, farba stolice), Mayo Clinic (pôrodná váha do ~2 týždňov).',
		tummy: '**Pasenie koníkov**: NHS, AAP (podľa Texas DSHS a CHOA).',
		growth:
			'**Rast**: WHO Child Growth Standards ([váha], [dĺžka], [obvod hlavy]); nízka pôrodná váha pod 2 500 g podľa WHO.'
	},
	privacy: {
		where:
			'Záznamy a profil bábätka sú uložené v priestore vašej rodiny (Google Firebase). Vidia ich iba jeho členovia, teda tí, ktorých ste pozvali.',
		reportLink:
			'Ak vytvoríte **odkaz na správu**, uloží sa kópia správy (meno, dátum narodenia a zvolené témy). Otvorí ju bez prihlásenia každý, kto má odkaz, kým nevyprší alebo ho nezrušíte v Rodina a zdieľanie.',
		account: 'Z účtu Google sa uloží tvoje meno a e-mail, aby bolo vidno, kto čo zapísal.',
		push: 'Ak zapneš upozornenia, uloží sa aj adresa tohto telefónu pre upozornenia a plán najbližších pripomienok, ktoré potom odošle server aplikácie.',
		noAds: '**Žiadne reklamy, žiadna analytika ani sledovacie nástroje.**',
		demo: 'Ukážkový režim ukladá všetko iba v tomto telefóne. Všetky záznamy si stiahneš v [Dáta a export].'
	},
	version: (version: string) => `Verzia ${version}`
} satisfies Shape<typeof en>;
