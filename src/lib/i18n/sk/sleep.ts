import type { sleep as en } from '../en/sleep';
import { g } from '../grammar';
import type { Shape } from '../shape';

export const sleep = {
	sleeping: 'Spí',
	awake: 'Hore',
	startNow: 'Začať spánok',
	get wokeSelf() {
		return g('Zobudil sa sám', 'Zobudila sa sama');
	},
	get wokeUs() {
		return g('Zobudili sme ho', 'Zobudili sme ju');
	},
	get wokeQuestion() {
		return g('Ako sa zobudil?', 'Ako sa zobudila?');
	},
	fellAsleep: 'Zaspanie',
	wokeUp: 'Prebudenie',
	wakeAround: 'Zobudiť okolo',
	latest: 'najneskôr',
	get lightSleepTip() {
		return `V okne buď, keď vidíš mykanie, pohyb očí pod viečkami alebo nepravidelné dýchanie (ľahký spánok). Ak nič, zobuď ${g('ho', 'ju')} do limitu aj tak, kŕmenie má prednosť. Okno je orientačné pravidlo: cykly sa menia aj u toho istého dieťaťa, presný čas neexistuje.`;
	},
	overlap: 'Prekrýva sa s iným spánkom'
} satisfies Shape<typeof en>;
