import type { demo as en } from '../en/demo';
import type { Shape } from '../shape';

export const demo = {
	dad: { name: 'Ocko', initial: 'O' },
	mom: { name: 'Mamka', initial: 'M' },
	newbornName: 'Adam',
	olderName: 'Ema',
	placeholderName: 'Bábätko',
	medicine: { name: 'Kvapky na bruško', dose: '1 dávka' },
	feedNote: 'Pekne sa prisal, spokojný.',
	kinds: {
		newborn: 'Novorodenec',
		older: '7 mesiacov',
		empty: 'Prázdna'
	}
} satisfies Shape<typeof en>;
