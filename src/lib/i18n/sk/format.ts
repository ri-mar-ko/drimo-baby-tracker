import type { format as en } from '../en/format';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const format = {
	today: 'dnes',
	yesterday: 'včera',
	todayIs: (day: string) => `Dnes, ${day}`,
	yesterdayWas: (day: string) => `Včera, ${day}`,
	h: 'h',
	min: 'min',
	s: 's',
	dayUnit: (n: number) => pluralSk(n, 'deň', 'dni', 'dní'),
	weekUnit: (n: number) => pluralSk(n, 'týždeň', 'týždne', 'týždňov'),
	monthUnit: (n: number) => pluralSk(n, 'mesiac', 'mesiace', 'mesiacov'),
	dayNth: (n: number) => `${n}. deň`,
	weekNth: (n: number) => `${n}. týždeň`,
	monthNth: (n: number) => `${n}. mesiac`
} satisfies Shape<typeof en>;
