// Notifications: push reminders on this phone.
export const notifications = {
	kinds: {
		wake: 'Wake-up',
		wakeHint: 'During sleep, before the suggested wake-up time',
		feed: 'Feeding',
		feedHint: 'Before the limit from the start of the last feed',
		soon: 'Sleep soon',
		soonHint: 'Before the time the baby usually falls asleep (from 3 months, from your own entries)'
	},
	off: 'Off',
	minutesAhead: 'minutes ahead',
	notInDemo: 'Notifications aren’t available in demo mode.',
	unsupported:
		'This browser doesn’t support notifications. Open the app from the home screen in Chrome.',
	thisPhone: 'Notifications on this phone',
	thisPhoneHint: 'They arrive even when the app is closed',
	blocked:
		'Notifications are blocked for this site. Allow them in the phone’s app settings (Notifications).',
	timer: 'Forgotten timer',
	timerHint: 'Feed paused 15 min, one side 45 min, nap 4 h or night 14 h',
	daily: 'Daily items',
	dailyHint: 'At the time you set for the item (Home → Daily), until it is logged',
	test: 'Send a test notification',
	footer: 'Each phone has its own settings. A notification may arrive a minute late.'
};
