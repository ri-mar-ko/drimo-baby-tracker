import type { types as en } from '../en/types';
import type { Shape } from '../shape';

export const types = {
	sleep: 'Spánok',
	feed: 'Kŕmenie',
	diaper: 'Plienka',
	tummy: 'Pasenie koníkov',
	vitaminD: 'Vitamín D',
	bath: 'Kúpanie',
	temp: 'Teplota',
	growth: 'Rast',
	note: 'Poznámka',
	medicine: 'Lieky',
	meal: 'Jedlo',
	visit: 'Lekár'
} satisfies Shape<typeof en>;
