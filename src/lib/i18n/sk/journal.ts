import type { journal as en } from '../en/journal';
import type { Shape } from '../shape';

export const journal = {
	add: {
		title: 'Pridať',
		editing: (type: string) => `Upraviť: ${type}`,
		running: (time: string) => `Beží ${time}`
	},
	calendar: {
		pickDay: 'Vyber deň',
		pickWeek: 'Vyber týždeň',
		pickMonth: 'Vyber mesiac'
	},
	dateNav: {
		previous: 'Predchádzajúci deň',
		next: 'Ďalší deň',
		pick: (day: string) => `${day}, vybrať deň`,
		today: 'Dnes'
	},
	list: {
		order: 'Zmeniť poradie',
		newestFirst: 'Najnovšie hore',
		morningFirst: 'Od rána',
		loggedBy: 'Kto zapísal',
		everyone: 'Všetci',
		emptyFiltered: (filter: string, today: boolean) =>
			today ? `${filter}: dnes nič` : `${filter}: v tento deň nič`,
		showAll: 'Zobraziť všetko',
		emptyToday: 'Dnes zatiaľ nič',
		emptyDay: (day: string) => `${day}: bez záznamov`,
		hintToday: 'Záznam pridáš cez + dole alebo priamo na Domove.',
		hintPast: 'Spätne ho pridáš cez + (Iný čas).'
	}
} satisfies Shape<typeof en>;
