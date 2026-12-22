import type { periods as en } from '../en/periods';
import type { Shape } from '../shape';

export const periods = {
	day: 'Deň',
	week: 'Týždeň',
	month: 'Mesiac',
	diapers: 'Plienky'
} satisfies Shape<typeof en>;
