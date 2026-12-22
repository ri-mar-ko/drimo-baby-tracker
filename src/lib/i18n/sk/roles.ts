import type { roles as en } from '../en/roles';
import type { Shape } from '../shape';

export const roles = {
	parent: 'Rodič',
	carer: 'Opatrovateľ',
	viewer: 'Len pozerá'
} satisfies Shape<typeof en>;
