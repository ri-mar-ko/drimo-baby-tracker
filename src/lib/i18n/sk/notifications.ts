import type { notifications as en } from '../en/notifications';
import type { Shape } from '../shape';

export const notifications = {
	kinds: {
		wake: 'Budenie',
		wakeHint: 'Počas spánku, pred navrhovaným časom budenia',
		feed: 'Kŕmenie',
		feedHint: 'Pred limitom od začiatku posledného kŕmenia',
		soon: 'Čoskoro spánok',
		soonHint: 'Pred časom, keď zvyčajne zaspáva (od 3 mesiacov, z vlastných záznamov)'
	},
	off: 'Vyp',
	minutesAhead: 'minút vopred',
	notInDemo: 'V ukážkovom režime nie sú upozornenia dostupné.',
	unsupported: 'Tento prehliadač upozornenia nepodporuje. Otvor aplikáciu z plochy v Chrome.',
	thisPhone: 'Upozornenia na tomto telefóne',
	thisPhoneHint: 'Prídu aj pri zavretej aplikácii',
	blocked:
		'Upozornenia sú pre túto stránku zablokované. Povoľ ich v nastaveniach aplikácie v telefóne (Upozornenia).',
	timer: 'Zabudnuté stopky',
	timerHint: 'Kŕmenie pozastavené 15 min, jeden prs 45 min, zdriemnutie 4 h alebo noc 14 h',
	daily: 'Denné položky',
	dailyHint: 'V čase, ktorý si pri položke nastavíš (Domov → Denne), kým nie je zapísaná',
	test: 'Poslať skúšobné upozornenie',
	footer: 'Každý telefón má vlastné nastavenie. Upozornenie môže prísť o minútu neskôr.'
} satisfies Shape<typeof en>;
