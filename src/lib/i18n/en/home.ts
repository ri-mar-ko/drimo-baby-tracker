// The rest of Home: the age bar, alerts, first steps, offers, the stage notice
// and the daily items sheet.
import { pluralEn } from '../grammar';

const days = (n: number) => `${n} ${pluralEn(n, 'day', 'days')}`;

export const home = {
	/** Dismisses a notice for good on this phone. */
	gotIt: 'Got it',
	age: {
		/** The name and age at the top; the tap opens the age in days, weeks and months. */
		aria: (name: string, age: string) => `${name}, age ${age}. Show age in days, weeks and months`,
		title: (name: string) => `${name}: age`,
		inDays: 'In days',
		inWeeks: 'In weeks',
		inMonths: 'In months',
		/** The day, week and month the baby is in, counted from 1. */
		current: 'Current',
		born: 'Born',
		days,
		/** Whole weeks and the days over: "3 weeks and 2 days". */
		weeks: (w: number, d: number) =>
			`${w} ${pluralEn(w, 'week', 'weeks')}${d ? ` and ${days(d)}` : ''}`,
		/** Whole calendar months and the days over. */
		months: (m: number, d: number) =>
			m ? `${m} ${pluralEn(m, 'month', 'months')}${d ? ` and ${days(d)}` : ''}` : 'under a month',
		/** Non-breaking inside each part, so a narrow screen breaks between them. */
		running: (day: number, week: number, month: number) =>
			`Day\u00a0${day} · Week\u00a0${week} · Month\u00a0${month}`
	},
	alerts: {
		dismiss: 'Dismiss alert'
	},
	daily: {
		pastDay: 'no entry · tap to add',
		reminderAt: (at: string) => `reminder at ${at}`,
		tapToLog: 'tap to log',
		remove: (name: string) => `Remove ${name} from daily items`,
		namePlaceholder: 'Name, e.g. probiotics',
		/** The parents' own words; the app suggests no amount. */
		dosePlaceholder: 'Amount, e.g. 5 drops (optional)',
		reminder: 'Reminder (optional)',
		noReminder: 'Off',
		add: 'Add',
		addOwn: 'Add your own item',
		note: 'Just your list and a note that it was given. What to give and how much is up to your doctor. Reminders go to phones with notifications on.'
	},
	/** The welcome card; the button symbol in bold sits between `before` and `after`. */
	firstSteps: {
		welcome: 'Welcome!',
		startFormula: {
			before: 'Start sleep with\u00a0',
			after: ', and log a bottle with the button on the Feeding card.'
		},
		start: { before: 'Start sleep and nursing with\u00a0', after: '.' },
		rest: { before: 'A diaper is one tap, everything else is under ', after: '.' },
		invite: 'Invite your partner'
	},
	offers: {
		meal: 'Starting solids? You can log meals: what was eaten, new foods, reactions. No targets or amounts.',
		mealYes: 'Turn on meals',
		notNow: 'Not now',
		mobile:
			'Rolling over or crawling yet? Then tummy time has no daily target; floor play is just logged.',
		mobileYes: 'Yes, already',
		notYet: 'Not yet'
	},
	stage: {
		/** "Mia is now in stage 3: The first weeks" */
		now: (name: string, n: number, stage: string) => `${name} is now in stage ${n}: ${stage}`,
		weightBack:
			'Birth weight regained. Per the guidelines, the baby no longer needs waking at night.',
		dayLimit: 'The limit can apply during the day only: then no waking and no reminders at night.',
		dayLimitAccept: 'No night waking',
		offLimit:
			'The feed limit can be turned off: no feed-by time and no waking, feeding follows meals.',
		offLimitAccept: 'Turn off limit',
		ownLimits: 'Your limits won’t change on their own. Always talk it over with your pediatrician.',
		keepLimit: 'Keep limit',
		seePlan: 'See the plan'
	}
};
