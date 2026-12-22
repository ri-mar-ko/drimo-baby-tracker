// Push reminders (reminders.ts) and the push settings on this phone
// (push.svelte.ts). The reminder texts are made on the phone that publishes
// them and stored in push/{wid}.items only so the cron can send them as they are.
const meanwhile = 'Until it’s fixed, keep an eye on feed and wake times in the app.';

export const reminders = {
	/** A daily item (its own name is the title) not ticked off yet. */
	dailyBody: 'Not logged yet today.',
	feedRunning: {
		title: 'Feed still running',
		body: (side: 'L' | 'R', since: string) =>
			`${side === 'L' ? 'Left' : 'Right'} side since ${since}. Forgot the timer?`
	},
	feedPaused: {
		title: 'Feed paused',
		body: (since: string) => `Since ${since}. If you’re done, tap Done.`
	},
	sleepRunning: {
		title: 'Sleep still running',
		body: (since: string) => `Since ${since}. Forgot the timer?`
	},
	wakeSoon: 'Wake soon',
	/** The parents' own nap cap or morning time, with the window around it. */
	capBody: (nap: boolean, target: string, from: string, to: string) =>
		`${nap ? 'Longest nap until' : 'Morning wake-up'} ${target} · window ${from}–${to}`,
	/** The wake-up window from the feed limit. */
	wakeBody: (around: string, from: string, to: string) =>
		`Wake around ${around} · window ${from}–${to}`,
	sleepSoon: {
		title: 'Sleep soon',
		body: (at: string) => `Usually falls asleep around ${at}.`
	},
	feedSoon: {
		title: 'Feed coming up',
		body: (latest: string, last: string) => `By ${latest} at the latest · last at ${last}`
	},
	/** The test notification, sent by the cron in the phone's language. */
	test: {
		title: 'Notifications are working',
		body: 'This is what a reminder will look like.'
	},
	push: {
		saveFailed: 'Couldn’t save the notification settings',
		enableFailed: 'Couldn’t turn on notifications',
		testSent: 'A test notification will arrive within a minute',
		stale: {
			title: 'Notifications aren’t working',
			text: (at: string) => `The server last checked them at ${at}. ${meanwhile}`
		},
		error: {
			title: 'Notifications can’t be sent',
			text: (error: string) => `The server reports an error (${error}). ${meanwhile}`
		}
	}
};
