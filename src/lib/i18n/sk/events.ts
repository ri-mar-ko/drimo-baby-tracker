import type { events as en } from '../en/events';
import type { Shape } from '../shape';

export const events = {
	visit: 'Návšteva lekára',
	running: 'prebieha',
	head: (cm: string) => `hlava ${cm}`,
	newFood: 'nové jedlo',
	filters: {
		diaper: 'Plienky',
		tummy: 'Pasenie',
		other: 'Ostatné'
	},
	csv: {
		separator: ';',
		columns: {
			type: 'typ',
			start: 'zaciatok',
			end: 'koniec',
			detail: 'detail',
			note: 'poznamka',
			by: 'zapisal'
		},
		wetAndDirty: 'Cikanie a kakanie',
		formerMember: 'odobraný člen'
	}
} satisfies Shape<typeof en>;
