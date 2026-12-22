import type { feed as en } from '../en/feed';
import type { Shape } from '../shape';

export const feed = {
	breast: 'Dojčenie',
	bottle: 'Fľaša',
	pump: 'Odsávanie',
	left: 'Ľavý',
	right: 'Pravý',
	leftShort: 'Ľ',
	rightShort: 'P',
	both: 'Oba',
	pause: 'Pauza',
	resume: 'Pokračovať',
	done: 'Hotovo',
	startWith: 'Začni',
	next: 'Ďalej',
	last: 'Naposledy',
	total: 'Spolu',
	breastMilk: 'Materské',
	formula: 'Umelé',
	feedBy: 'Nakŕmiť najneskôr'
} satisfies Shape<typeof en>;
