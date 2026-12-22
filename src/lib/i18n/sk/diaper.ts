import type { diaper as en } from '../en/diaper';
import type { Shape } from '../shape';

export const diaper = {
	wet: 'Cikanie',
	dirty: 'Kakanie',
	both: 'Oboje',
	color: 'Farba',
	colors: {
		meconium: 'Smolka',
		green: 'Zelená',
		yellow: 'Žltá',
		brown: 'Hnedá',
		pale: 'Bledá',
		red: 'S krvou'
	}
} satisfies Shape<typeof en>;
