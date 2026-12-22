import type { common as en } from '../en/common';
import { g } from '../grammar';
import type { Shape } from '../shape';

export const common = {
	save: 'Uložiť',
	delete: 'Vymazať',
	undo: 'Späť',
	saved: 'Uložené',
	deleted: 'Vymazané',
	now: 'Teraz',
	more: 'Viac',
	addNote: '+ poznámka',
	get notePlaceholder() {
		return `Napr. ${g('nepokojný', 'nepokojná')} po kŕmení`;
	},
	otherTime: 'Iný čas',
	start: 'Začiatok',
	end: 'Koniec',
	duration: 'Trvanie',
	discard: 'Zahodiť',
	edit: 'Upraviť',
	logLater: 'Zapísať spätne',
	live: 'Stopky',
	disclaimer:
		'Aplikácia poskytuje všeobecné informácie podľa verejných odporúčaní (AAP, CDC, NHS). Nie je to lekárska rada a nenahrádza pediatra. Pri obavách kontaktujte lekára.'
} satisfies Shape<typeof en>;
