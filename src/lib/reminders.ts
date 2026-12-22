// Upcoming push reminders, worked out on the phone from the same guidance the
// live card shows. They are written to Firestore, and a Cloudflare cron sends
// each one when it's due, minus every phone's own lead time (see
// src/worker). Times in the text are formatted here, in local time, and the
// text is written in every language, so the cron can send each phone its own.
import { MIN, time } from './format';
import { suggest } from './guidance/suggest';
import { currentLang, inLang, languages, t, type Lang } from './i18n';
import type { CapPlan } from './guidance/usual';
import type { BreastSegment, FeedLimit, Ms } from './types';

/** soon: the baby's usual time to fall asleep is near (opt-in). */
export type ReminderKind = 'wake' | 'feed' | 'timer' | 'soon' | 'daily';

export interface Reminder {
	/** Stable while the moment it's about doesn't change, so it's sent once. */
	key: string;
	kind: ReminderKind;
	/** When it's due; each phone subtracts its own lead time. */
	at: Ms;
	/** In the language of the phone that planned it; what a phone without `texts` is sent. */
	title: string;
	body: string;
	/** The same text per language. Missing in a plan from an older version. */
	texts?: Partial<Record<Lang, ReminderText>>;
}

export interface ReminderText {
	title: string;
	body: string;
}

/** Minutes before `at` per kind; null = off. */
export type Leads = Record<ReminderKind, number | null>;

export const DEFAULT_LEADS: Leads = { wake: 10, feed: 15, timer: 0, soon: null, daily: 0 };

/** A breastfeed paused this long, or one side running this long, looks forgotten. */
export const PAUSED_FOR_MIN = 15;
export const SIDE_FOR_MIN = 45;
/** A sleep still running after this long looks forgotten: a nap, and a night. */
export const NAP_FOR_MIN = 4 * 60;
export const NIGHT_FOR_MIN = 14 * 60;

export interface ReminderInput {
	now: Ms;
	ageDays: number;
	feedAnchor: Ms | null;
	maxFeedGapMin: number;
	weightRegained: boolean;
	birthWeightG?: number;
	wakingReleased?: boolean;
	feedLimit?: FeedLimit;
	maxFeedGapNightMin?: number;
	nightStartHour?: number;
	nightEndHour?: number;
	cycleMin: number;
	sleep: { id: string; start: Ms; wakeCycle?: number; night?: boolean } | null;
	/** The parents' nap cap or morning time for the running sleep. */
	cap?: CapPlan | null;
	/** Awake: when the baby usually falls asleep next, from the baby's own data. */
	usualAsleepAt?: Ms | null;
	/** Daily items with a reminder time, not ticked off yet: today's and tomorrow's. */
	daily?: { id: string; name: string; at: Ms }[];
	/** A running breastfeed. */
	feed: { id: string; segments: BreastSegment[] } | null;
}

/** The plan, with every reminder's text in each of the app's languages. */
export function planReminders(i: ReminderInput): Reminder[] {
	const own = plan(i);
	const byLang = languages.map(
		({ value }) => [value, value === currentLang() ? own : inLang(value, () => plan(i))] as const
	);
	return own.map((r, n) => ({
		...r,
		texts: Object.fromEntries(
			byLang.map(([lang, list]) => [lang, { title: list[n].title, body: list[n].body }])
		)
	}));
}

/** The plan in the current language. */
function plan(i: ReminderInput): Reminder[] {
	const out: Reminder[] = [];
	// The parents' own wording and time; the app adds nothing to it.
	for (const d of i.daily ?? [])
		out.push({
			key: `daily:${d.id}:${d.at}`,
			kind: 'daily',
			at: d.at,
			title: d.name,
			body: t.reminders.dailyBody
		});

	if (i.feed) {
		// While feeding, only the forgotten-timer reminder makes sense.
		const running = i.feed.segments.find((s) => s.end === null);
		const last = i.feed.segments.at(-1);
		if (running) {
			out.push({
				key: `timer:${i.feed.id}:${running.start}`,
				kind: 'timer',
				at: running.start + SIDE_FOR_MIN * MIN,
				title: t.reminders.feedRunning.title,
				body: t.reminders.feedRunning.body(running.side, time(running.start))
			});
		} else if (last?.end) {
			out.push({
				key: `timer:${i.feed.id}:${last.end}`,
				kind: 'timer',
				at: last.end + PAUSED_FOR_MIN * MIN,
				title: t.reminders.feedPaused.title,
				body: t.reminders.feedPaused.body(time(last.end))
			});
		}
		return out;
	}

	const s = suggest({
		ageDays: i.ageDays,
		now: i.now,
		lastFeedStart: i.feedAnchor,
		sleepStart: i.sleep?.start ?? null,
		lastWake: null,
		maxFeedGapMin: i.maxFeedGapMin,
		weightRegained: i.weightRegained,
		birthWeightG: i.birthWeightG,
		wakingReleased: i.wakingReleased,
		feedLimit: i.feedLimit,
		maxFeedGapNightMin: i.maxFeedGapNightMin,
		nightStartHour: i.nightStartHour,
		nightEndHour: i.nightEndHour,
		cycleMin: i.cycleMin,
		wakeCycle: i.sleep?.wakeCycle
	});
	if (i.sleep) {
		// Nobody stopped the timer: a nap this long, or a night, was probably forgotten.
		const forMin = i.sleep.night ? NIGHT_FOR_MIN : NAP_FOR_MIN;
		out.push({
			key: `timer:${i.sleep.id}:${i.sleep.start}`,
			kind: 'timer',
			at: i.sleep.start + forMin * MIN,
			title: t.reminders.sleepRunning.title,
			body: t.reminders.sleepRunning.body(time(i.sleep.start))
		});
		// No feed limit to wake for, but the parents' own nap cap or morning time.
		if (!s.sleep && i.cap) {
			out.push({
				key: `wake:${i.sleep.id}:${i.cap.suggested}`,
				kind: 'wake',
				at: i.cap.suggested,
				title: t.reminders.wakeSoon,
				body: t.reminders.capBody(
					i.cap.kind === 'nap',
					time(i.cap.target),
					time(i.cap.window.from),
					time(i.cap.window.to)
				)
			});
		}
	} else if (i.usualAsleepAt && i.usualAsleepAt > i.now) {
		out.push({
			key: `soon:${i.usualAsleepAt}`,
			kind: 'soon',
			at: i.usualAsleepAt,
			title: t.reminders.sleepSoon.title,
			body: t.reminders.sleepSoon.body(time(i.usualAsleepAt))
		});
	}
	// Without a logged feed or with the limit off there's nothing more to remind
	// of, and the wake suggestion would just move with every cycle.
	if (s.latest === null || i.feedAnchor === null) return out;

	out.push({
		key: `feed:${s.latest}`,
		kind: 'feed',
		at: s.latest,
		title: t.reminders.feedSoon.title,
		body: t.reminders.feedSoon.body(time(s.latest), time(i.feedAnchor))
	});
	// When the suggestion is the limit itself, the feed reminder says it all.
	if (i.sleep && s.sleep && s.sleep.suggested < s.latest) {
		const w = s.sleep.window;
		out.push({
			key: `wake:${i.sleep.id}:${s.sleep.suggested}`,
			kind: 'wake',
			at: s.sleep.suggested,
			title: t.reminders.wakeSoon,
			body: t.reminders.wakeBody(time(s.sleep.suggested), time(w.from), time(w.to))
		});
	}
	return out;
}
