import { t } from './i18n';

/** Epoch milliseconds. */
export type Ms = number;

export type Side = 'L' | 'R';

export type PooColor = 'meconium' | 'green' | 'yellow' | 'brown' | 'pale' | 'red';

export interface BreastSegment {
	side: Side;
	start: Ms;
	/** null while this side is actively running. */
	end: Ms | null;
}

export type FeedData =
	| { kind: 'breast'; segments: BreastSegment[] }
	| { kind: 'bottle'; ml: number; milk: 'breast' | 'formula' }
	/** Pumped milk: not a feed, so it never moves the feed limit. */
	| { kind: 'pump'; ml: number; side?: Side | 'both' };

export interface EventDataMap {
	/** wokeBy: how the sleep ended, used to learn the baby's own cycle length. */
	sleep: {
		location?: string;
		wokeBy?: 'self' | 'us';
		/** Wake at the end of this cycle instead of the suggested one; this sleep only. */
		wakeCycle?: number;
	};
	feed: FeedData;
	diaper: { wet: boolean; dirty: boolean; color?: PooColor };
	/** pausedAt: paused since then; pausedMs: paused time so far, not counted. */
	tummy: { pausedAt?: Ms; pausedMs?: number };
	vitaminD: Record<string, never>;
	bath: Record<string, never>;
	temp: { celsius: number };
	growth: { weightG?: number; lengthCm?: number; headCm?: number };
	note: Record<string, never>;
	/**
	 * Free text, as written by the parents; the app never suggests a dose.
	 * daily: ticked off from the family's daily items ({@link DailyItem}), by its id.
	 */
	medicine: { name: string; dose?: string; daily?: string };
	/** Solids: what was eaten, whether a food was new, and how it went. No targets. */
	meal: { foods?: string; firstTime?: boolean; reaction?: string };
	/** A doctor's visit: the note carries what was said; numbers are optional. */
	visit: { weightG?: number; lengthCm?: number };
}

export type EventType = keyof EventDataMap;

interface EventBase {
	id: string;
	start: Ms;
	/** null = running timer (shared across devices). */
	end: Ms | null;
	note?: string;
	createdBy: string;
	createdAt: Ms;
	updatedAt: Ms;
	/** Who changed it last, when that isn't the person who added it. */
	updatedBy?: string;
	deleted?: boolean;
}

export type BabyEvent = {
	[K in EventType]: EventBase & { type: K; data: EventDataMap[K] };
}[EventType];

export type EventOf<K extends EventType> = Extract<BabyEvent, { type: K }>;

/** A feed the baby had: breast or bottle, not pumping. */
export const isFeed = (e: BabyEvent): e is EventOf<'feed'> =>
	e.type === 'feed' && e.data.kind !== 'pump';

/** Not a type guard: a feed that isn't pumping is still a feed. */
export const isPump = (e: BabyEvent): boolean => e.type === 'feed' && e.data.kind === 'pump';

/** Entry types switched on for a new workspace; the rest are under Settings, Entry types. */
export const DEFAULT_TYPES: EventType[] = [
	'sleep',
	'feed',
	'diaper',
	'tummy',
	'vitaminD',
	'medicine',
	'bath',
	'temp',
	'growth',
	'visit',
	'note'
];

/** Something the family gives every day (vitamin D, drops); the app gives no dose and no advice. */
export interface DailyItem {
	id: string;
	name: string;
	/** Optional reminder, in minutes after midnight, sent while it isn't ticked off. */
	remindMin?: number;
	/** How much, in the parents' own words ("5 drops"); copied onto each entry. Never suggested by the app. */
	dose?: string;
}

/**
 * When the parents' own feed limit applies: always, only by day (a sleep started
 * in the night hours, or a night feed while awake, has no limit), or never. Until
 * birth weight is back the newborn limit applies regardless.
 */
export type FeedLimit = 'all' | 'day' | 'off';

export type FeedingType = 'breast' | 'formula' | 'mixed';

export type Sex = 'm' | 'f';

export interface BabyProfile {
	name: string;
	/** ISO date, e.g. 2026-10-05 */
	birthDate: string;
	/** For the WHO growth percentiles; without it there are none. */
	sex?: Sex;
	/** A 256 px JPEG data URL, or `emoji:🐣`; without it the bubble shows the initial. */
	avatar?: string;
	feedingType: FeedingType;
	weightRegained: boolean;
	/** Asked in the profile; the first measurement in Growth may be days later. */
	birthWeightG?: number;
	/** Low birth weight only: the pediatrician said waking to feed is no longer needed. */
	wakingReleased?: boolean;
	/** User's own rule: max minutes from the start of the last feed. */
	maxFeedGapMin: number;
	/** Unset for a baby under six weeks at setup: 'all'. */
	feedLimit?: FeedLimit;
	/** Own max gap for a sleep started in the night hours (awake: a night feed); missing: same as the day. */
	maxFeedGapNightMin?: number;
	/** The parents' own longest nap, in minutes; the sleep card then shows when to wake. */
	napCapMin?: number;
	/** The parents' own morning wake time, in minutes after midnight. */
	morningWakeMin?: number;
	/** The family's own daily items, next to vitamin D. */
	dailyItems?: DailyItem[];
	/** The baby rolls or crawls: tummy time has no daily target any more. */
	mobile?: boolean;
	enabledTypes: EventType[];
	nightStartHour: number;
	nightEndHour: number;
}

/**
 * parent: everything. carer: logs and edits entries, no settings, export or
 * inviting. viewer: reads only. Members from before roles have none: parents.
 */
export type Role = 'parent' | 'carer' | 'viewer';
export const ROLE_LABEL: Record<Role, string> = {
	get parent() {
		return t.roles.parent;
	},
	get carer() {
		return t.roles.carer;
	},
	get viewer() {
		return t.roles.viewer;
	}
};
/** A family has at most this many of each (the rules cap the total at their sum). */
export const MAX_PARENTS = 2;
export const MAX_OTHERS = 6;

export interface Member {
	id: string;
	name: string;
	initial: string;
	role?: Role;
}
