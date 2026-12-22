import type { growthDetail as en } from '../en/growthDetail';
import { g, pluralSk } from '../grammar';
import type { Shape } from '../shape';
import type { Sex } from '../../types';

const children = (sex: Sex) => (sex === 'm' ? 'chlapcov' : 'dievčat');
const days = (n: number) => `${n} ${pluralSk(n, 'deň', 'dni', 'dní')}`;

export const growthDetail = {
	measures: {
		weight: { label: 'Váha', title: 'Váha', tile: 'Váha' },
		length: { label: 'Dĺžka', title: 'Dĺžka', tile: 'Dĺžka' },
		head: { label: 'Hlava', title: 'Obvod hlavy', tile: 'Obvod hlavy' }
	},
	rank: (r: number) => (r < 1 ? '<1.' : r > 99 ? '>99.' : `${r}.`),
	whoPercentile: 'percentil WHO',
	percentileShort: (r: number) =>
		r < 1 ? 'pod 1. percentilom' : r > 99 ? 'nad 99. percentilom' : `≈ ${r}. percentil`,
	inDays: (n: number) => `za ${days(n)}`,
	sinceBirth: 'od narodenia',
	sinceFirst: 'od prvého merania',
	perWeek: (amount: string) => `To je asi ${amount} za týždeň.`,
	whoMedian: (amount: string) => `Stredná krivka WHO za rovnaký čas stúpne asi o ${amount}.`,
	lowest: (amount: string, day: number, pct: string) =>
		`Najnižšia váha ${amount} (${day}. deň), ${pct} % pod pôrodnou.`,
	regained: (day: number, sex: Sex | undefined) =>
		`Pôrodnú váhu ${g('dobehol', 'dobehla', sex)} najneskôr ${day}. deň.`,
	title: 'Od posledného merania',
	notMeasured: 'zatiaľ nemerané',
	change: (amount: string, n: number) => `${amount} za ${days(n)}`,
	percentile: {
		weight: {
			below: (sex: Sex) => `Zo 100 ${children(sex)} rovnakého veku váži menej menej ako jeden.`,
			above: (sex: Sex) => `Zo 100 ${children(sex)} rovnakého veku váži viac menej ako jeden.`,
			within: (sex: Sex, r: number) =>
				`${r}. percentil: zo 100 ${children(sex)} rovnakého veku ich asi ${r} váži menej a ${100 - r} viac.`
		},
		length: {
			below: (sex: Sex) => `Zo 100 ${children(sex)} rovnakého veku je kratší menej ako jeden.`,
			above: (sex: Sex) => `Zo 100 ${children(sex)} rovnakého veku je dlhší menej ako jeden.`,
			within: (sex: Sex, r: number) =>
				`${r}. percentil: zo 100 ${children(sex)} rovnakého veku ich asi ${r} je kratších a ${100 - r} dlhších.`
		},
		head: {
			below: (sex: Sex) =>
				`Zo 100 ${children(sex)} rovnakého veku má menší obvod hlavy menej ako jeden.`,
			above: (sex: Sex) =>
				`Zo 100 ${children(sex)} rovnakého veku má väčší obvod hlavy menej ako jeden.`,
			within: (sex: Sex, r: number) =>
				`${r}. percentil: zo 100 ${children(sex)} rovnakého veku ich asi ${r} má menší obvod hlavy a ${100 - r} väčší.`
		},
		notAGrade:
			'Nie je to známka. Zdravé deti sú na 5. aj na 90. percentile; dôležité je, že si dieťa drží svoju krivku a nepreskakuje medzi pásmi.',
		age: 'Vek sa ráta od narodenia, pri predčasne narodenom bábätku platí korigovaný vek. Krivky sú od WHO a sú orientačné; rast hodnotí pediater.'
	}
} satisfies Shape<typeof en>;
