import type { language as en } from '../en/language';
import type { Shape } from '../shape';

export const language = {
	title: 'Jazyk',
	note: 'Len na tomto telefóne. Aplikácia sa načíta znova v novom jazyku.'
} satisfies Shape<typeof en>;
