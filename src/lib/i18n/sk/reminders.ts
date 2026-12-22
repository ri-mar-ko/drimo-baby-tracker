import type { reminders as en } from '../en/reminders';
import type { Shape } from '../shape';

const meanwhile = 'Kým sa to neopraví, sleduj čas kŕmenia a budenia v aplikácii.';

export const reminders = {
	dailyBody: 'Dnes ešte nie je zapísané.',
	feedRunning: {
		title: 'Kŕmenie stále beží',
		body: (side: 'L' | 'R', since: string) =>
			`${side === 'L' ? 'Ľavý' : 'Pravý'} prs od ${since}. Zabudnuté stopky?`
	},
	feedPaused: {
		title: 'Kŕmenie je pozastavené',
		body: (since: string) => `Od ${since}. Ak ste skončili, ťukni na Hotovo.`
	},
	sleepRunning: {
		title: 'Spánok stále beží',
		body: (since: string) => `Od ${since}. Zabudnuté stopky?`
	},
	wakeSoon: 'Čoskoro budiť',
	capBody: (nap: boolean, target: string, from: string, to: string) =>
		`${nap ? 'Najdlhšie zdriemnutie' : 'Ranné budenie'} ${target} · okno ${from}–${to}`,
	wakeBody: (around: string, from: string, to: string) =>
		`Budiť okolo ${around} · okno ${from}–${to}`,
	sleepSoon: {
		title: 'Čoskoro spánok',
		body: (at: string) => `Zvyčajne zaspáva okolo ${at}.`
	},
	feedSoon: {
		title: 'Blíži sa kŕmenie',
		body: (latest: string, last: string) => `Najneskôr o ${latest} · posledné o ${last}`
	},
	test: {
		title: 'Upozornenia fungujú',
		body: 'Takto bude vyzerať pripomienka.'
	},
	push: {
		saveFailed: 'Nastavenie upozornení sa nepodarilo uložiť',
		enableFailed: 'Upozornenia sa nepodarilo zapnúť',
		testSent: 'Skúšobné upozornenie príde do minúty',
		stale: {
			title: 'Upozornenia nefungujú',
			text: (at: string) => `Server ich naposledy kontroloval o ${at}. ${meanwhile}`
		},
		error: {
			title: 'Upozornenia sa nedajú odoslať',
			text: (error: string) => `Server hlási chybu (${error}). ${meanwhile}`
		}
	}
} satisfies Shape<typeof en>;
