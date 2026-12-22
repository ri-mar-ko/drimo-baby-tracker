import type { charts as en } from '../en/charts';
import { g } from '../grammar';
import type { Shape } from '../shape';

export const charts = {
	dayLanes: {
		sleep: 'spánok',
		feeds: 'kŕmenie',
		diapers: 'plienky',
		sleepAria: (at: string, length: string) => `Spánok ${at}, ${length}`,
		leftAria: (at: string) => `Kŕmenie ľavý ${at}`,
		rightAria: (at: string) => `Kŕmenie pravý ${at}`,
		bottleAria: (at: string) => `Fľaša ${at}`,
		wetAria: (at: string) => `Plienka ${at}: cikanie`,
		dirtyAria: (at: string) => `Plienka ${at}: kakanie`,
		bothAria: (at: string) => `Plienka ${at}: cikanie aj kakanie`,
		emptyToday: 'Spánok, kŕmenie a plienky sa ukážu tu',
		emptyDay: 'V tento deň nie sú záznamy'
	},
	night: {
		title: 'Noc',
		none: 'Pre túto noc nie je zapísaný spánok.',
		total: 'spánok v noci',
		get fellAsleep() {
			return g('zaspal', 'zaspala');
		},
		wakeUps: 'prebudenia',
		awake: (length: string) => ({ before: 'hore ', bold: length, after: '' }),
		fellAsleepAt: (at: string) => ({ before: '', bold: at, after: ` ${g('zaspal', 'zaspala')}` }),
		longest: (length: string) => `najdlhšie ${length}`,
		stillAsleep: 'ešte spí',
		wokeUpAt: (at: string) => ({
			before: `${g('prebudil sa', 'prebudila sa')} `,
			bold: at,
			after: ''
		}),
		similar: (n: number, average: string) =>
			`Podobne ako ${g('jeho', 'jej')} priemer posledných ${n} nocí (${average}).`,
		more: (diff: string, n: number, average: string) =>
			`O ${diff} viac ako ${g('jeho', 'jej')} priemer posledných ${n} nocí (${average}).`,
		less: (diff: string, n: number, average: string) =>
			`O ${diff} menej ako ${g('jeho', 'jej')} priemer posledných ${n} nocí (${average}).`
	},
	regularity: {
		title: 'Pravidelnosť',
		aria: 'Pravidelnosť spánku',
		bedtime: 'Zaspáva na noc',
		morning: 'Ranné prebudenie',
		average: (at: string) => `Ø ${at}`,
		note: 'U novorodencov sa denný rytmus ustaľuje okolo 6.–12. týždňa. Zatiaľ je to skôr pre zaujímavosť.'
	},
	sleepPattern: {
		title: 'Vzorec spánku',
		note: 'Každý stĺpec je jeden deň, zhora polnoc. Tmavšie pozadie = noc.'
	},
	weight: {
		label: 'Vývoj váhy',
		empty: 'Zatiaľ žiadne meranie',
		percentile: (p: number) => `${p}.`
	}
} satisfies Shape<typeof en>;
