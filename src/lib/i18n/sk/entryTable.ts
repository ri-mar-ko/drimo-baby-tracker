import type { entryTable as en } from '../en/entryTable';
import type { Shape } from '../shape';

export const entryTable = {
	title: 'Všetky záznamy',
	empty: 'V tomto období nič.',
	columns: {
		date: 'Dátum',
		fromTo: 'Od – do',
		length: 'Dĺžka',
		sides: 'Strany',
		time: 'Čas',
		kind: 'Typ'
	},
	now: 'teraz'
} satisfies Shape<typeof en>;
