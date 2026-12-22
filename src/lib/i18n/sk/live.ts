import type { Side } from '../../types';
import type { live as en } from '../en/live';
import { g } from '../grammar';
import type { Shape } from '../shape';

export const live = {
	overview: 'Prehľad',
	pausedSince: (at: string) => `Pauza · začiatok ${at}`,
	startedAt: 'Začalo o',
	sleep: {
		since: (at: string) => `Spí od ${at}`,
		editStart: (at: string) => `Spí od ${at}, upraviť začiatok`,
		edit: 'Upraviť spánok',
		get fellAsleepAt() {
			return g('Zaspal o', 'Zaspala o');
		},
		whenToWake: 'Kedy budiť',
		wakeNow: 'budiť hneď',
		window: (from: string, to: string) => `okno ${from}–${to}`,
		tip: 'Tip k budeniu',
		cycleNote: (min: number, learned: boolean) =>
			`Cyklus ${min} min (${learned ? g('jeho vlastný', 'jej vlastný') : 'podľa veku'}).`,
		get fellAsleep() {
			return g('zaspal', 'zaspala');
		},
		now: 'teraz',
		limit: 'limit',
		wake: 'budiť',
		cycleNth: (k: number) => `${k}. cyklus`,
		cyclePast: '(uplynul)',
		backTo: (at: string) => `Späť na odporúčanie ${at}`,
		overdueSince: (at: string) => `Kŕmenie po limite od ${at}`,
		wakeBy: (at: string) => `${g('Zobuď ho do', 'Zobuď ju do')} ${at}`,
		nthSleepToday: (n: number) => `${n}. spánok dnes`,
		nightSleep: 'nočný spánok',
		nthNapToday: (n: number) => `${n}. zdriemnutie dnes`,
		noLimit: 'bez limitu, nebudí sa',
		wakeAround: 'Budiť okolo',
		napCap: (at: string) => `najdlhšie zdriemnutie do ${at}`,
		morningWake: (at: string) => `ranné budenie ${at}`,
		usuallyNap: (span: string, until: string) =>
			`Takéto zdriemnutie zvyčajne trvá ${span}, do ${until}.`,
		usuallyNight: (span: string, until: string) =>
			`Tento úsek noci zvyčajne trvá ${span}, do ${until}.`
	},
	feed: {
		editStart: (at: string) => `Dojčenie od ${at}, upraviť začiatok`,
		sideSince: (side: Side, at: string) => `${side === 'L' ? 'Ľavý' : 'Pravý'} prs od ${at}`,
		edit: 'Upraviť dojčenie',
		pauseSide: (side: Side) => `Pauza, ${side === 'L' ? 'ľavý' : 'pravý'} prs`,
		resumeSide: (side: Side) => `Pokračovať, ${side === 'L' ? 'ľavý' : 'pravý'} prs`
	},
	tummy: {
		since: (at: string) => `Pasenie od ${at}`,
		editStart: (at: string) => `Pasenie od ${at}, upraviť začiatok`,
		edit: 'Upraviť pasenie koníkov',
		today: (min: number, target: number) =>
			target ? `Dnes spolu ${min} z ${target} min` : `Dnes spolu ${min} min`
	}
} satisfies Shape<typeof en>;
