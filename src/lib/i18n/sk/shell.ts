import type { shell as en } from '../en/shell';
import type { Shape } from '../shape';

export const shell = {
	back: 'Späť',
	addEntry: 'Pridať záznam',
	update: 'Nová verzia · aktualizovať',
	refreshing: 'Obnovujem'
} satisfies Shape<typeof en>;
