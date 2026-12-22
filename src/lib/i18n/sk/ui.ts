import type { ui as en } from '../en/ui';
import type { Shape } from '../shape';

export const ui = {
	changeDay: (day: string) => `Deň: ${day}, zmeniť`,
	sheet: {
		close: 'Zavrieť',
		back: 'Späť'
	},
	durationPicker: {
		minus: 'Mínus minúta',
		plus: 'Plus minúta',
		slider: 'Trvanie v minútach'
	},
	monthGrid: {
		previous: 'Predchádzajúci mesiac',
		next: 'Ďalší mesiac',
		wholeMonth: 'Celý mesiac',
		withEntries: (day: string) => `${day}, so záznamami`
	},
	timeChips: {
		time: 'Čas',
		ago: (span: string) => `pred ${span}`,
		changeTime: (label: string, time: string) => `${label} ${time}, zmeniť`,
		earlier: (min: number) => `O ${min} min skôr`,
		later: (min: number) => `O ${min} min neskôr`
	},
	timeRing: {
		picker: 'Výber času spánku',
		changeLength: (length: string) => `Trvanie: ${length}. Zmeniť`,
		endNow: 'Koniec teraz'
	},
	timeWheels: {
		hours: 'hodiny',
		minutes: 'minúty'
	}
} satisfies Shape<typeof en>;
