// The widgets of Home: which exist, their default order, and how a phone's
// saved order and hidden list are applied. Pure; the per-phone state is in
// homeLayout.svelte.ts.
import { DAY, dayShort, duration, startOfDay } from './format';
import { t } from './i18n';
import { mergeOrder } from './order';
import type { BabyEvent, EventType, FeedingType, Ms } from './types';

export type WidgetId =
	'sleep' | 'feed' | 'diaper' | 'tummy' | 'meal' | 'growth' | 'vitaminD' | 'other';

export interface WidgetDef {
	id: WidgetId;
	title: string;
	doodle: EventType | 'more';
	tint: string;
	/**
	 * action: full width with its one-tap buttons; tile: half width; list: full
	 * width rows that close Home, Daily and then Other, never moved.
	 */
	kind: 'action' | 'tile' | 'list';
	/** Shown only while this entry type is switched on in the entry types setting. */
	needs?: EventType;
}

// The titles are getters, read in the current language when shown.
export const WIDGETS: Record<WidgetId, WidgetDef> = {
	sleep: {
		id: 'sleep',
		get title() {
			return t.types.sleep;
		},
		doodle: 'sleep',
		tint: 'bg-sleep-soft',
		kind: 'action'
	},
	feed: {
		id: 'feed',
		get title() {
			return t.types.feed;
		},
		doodle: 'feed',
		tint: 'bg-feed-soft',
		kind: 'action'
	},
	diaper: {
		id: 'diaper',
		get title() {
			return t.widgets.titles.diaper;
		},
		doodle: 'diaper',
		tint: 'bg-diaper-soft',
		kind: 'action'
	},
	tummy: {
		id: 'tummy',
		get title() {
			return t.widgets.titles.tummy;
		},
		doodle: 'tummy',
		tint: 'bg-tummy-soft',
		kind: 'tile',
		needs: 'tummy'
	},
	meal: {
		id: 'meal',
		get title() {
			return t.types.meal;
		},
		doodle: 'meal',
		tint: 'bg-feed-soft',
		kind: 'tile',
		needs: 'meal'
	},
	growth: {
		id: 'growth',
		get title() {
			return t.types.growth;
		},
		doodle: 'growth',
		tint: 'bg-tummy-soft',
		kind: 'action',
		needs: 'growth'
	},
	// Vitamin D and the family's own daily items, a row each with its one-tap
	// button; absent when there are neither.
	vitaminD: {
		id: 'vitaminD',
		get title() {
			return t.widgets.titles.daily;
		},
		doodle: 'vitaminD',
		tint: 'bg-accent/25',
		kind: 'list'
	},
	other: {
		id: 'other',
		get title() {
			return t.widgets.titles.other;
		},
		doodle: 'more',
		tint: 'bg-card-2',
		kind: 'list'
	}
};

/**
 * Default order. The full-width widgets keep their places at every age: sleep,
 * feeding, diapers, then growth. The tiles shift: tummy time first while it has
 * a target, meals first from about 4 months. Daily and Other close the screen.
 */
export function defaultOrder(ageDays: number): WidgetId[] {
	const actions: WidgetId[] = ['sleep', 'feed', 'diaper', 'growth'];
	const tiles: WidgetId[] = ageDays < 123 ? ['tummy', 'meal'] : ['meal', 'tummy'];
	return [...actions, ...tiles, 'vitaminD', 'other'];
}

/**
 * Widgets that are not on Home until a parent adds them while arranging. None
 * today: every card is on, tummy time too (its timer starts only from its
 * card), and Home offers to hide one that goes unused for two weeks.
 */
export const OFF_BY_DEFAULT: readonly WidgetId[] = [];

export interface SavedLayout {
	/** Empty until the parent moves something: the age default applies. */
	order: WidgetId[];
	hidden: WidgetId[];
	/** Widgets that are off by default and were added on this phone. */
	shown?: WidgetId[];
}

/** Whether a widget is on in this phone's layout. */
export const widgetOn = (saved: SavedLayout, id: WidgetId) =>
	OFF_BY_DEFAULT.includes(id) ? !!saved.shown?.includes(id) : !saved.hidden.includes(id);

export interface Slot {
	id: WidgetId;
	on: boolean;
}

/**
 * The widgets to draw, in order. A saved order wins; widgets it doesn't know
 * (added since, or newly switched on) go where the default puts them among the
 * tiles. Widgets whose entry type is switched off are left out, as are `absent`
 * ones (nothing to show yet, e.g. no daily item set up).
 */
export function layoutFor(
	saved: SavedLayout,
	ageDays: number,
	enabledTypes: readonly EventType[],
	absent: readonly WidgetId[] = []
): Slot[] {
	const usable = (id: WidgetId) =>
		id in WIDGETS &&
		!absent.includes(id) &&
		(!WIDGETS[id].needs || enabledTypes.includes(WIDGETS[id].needs));
	return mergeOrder(saved.order, defaultOrder(ageDays))
		.filter(usable)
		.map((id) => ({ id, on: widgetOn(saved, id) }));
}

/** How long a widget goes unused before Home offers to hide it. */
export const UNUSED_AFTER_DAYS = 14;

const usedBy: Partial<Record<WidgetId, (e: BabyEvent) => boolean>> = {
	diaper: (e) => e.type === 'diaper',
	tummy: (e) => e.type === 'tummy',
	vitaminD: (e) => e.type === 'vitaminD' || (e.type === 'medicine' && !!e.data.daily),
	meal: (e) => e.type === 'meal'
};

/**
 * Shown widgets with no entry for two weeks, in a family that has been logging
 * something else all that time. Sleep, feeding, growth (weighed rarely) and
 * Other are never offered for hiding.
 */
export function unusedWidgets(
	events: BabyEvent[],
	slots: Slot[],
	now: Ms,
	/** Not asked about, e.g. the daily tile of a family that never set up a daily item. */
	skip: readonly WidgetId[] = []
): WidgetId[] {
	const since = now - UNUSED_AFTER_DAYS * DAY;
	const live = events.filter((e) => !e.deleted);
	// Logging for at least two weeks, and still logging.
	if (!live.some((e) => e.start < since) || !live.some((e) => e.start >= since)) return [];
	return slots
		.filter(
			(s) =>
				s.on &&
				usedBy[s.id] &&
				!skip.includes(s.id) &&
				!live.some((e) => e.start >= since && usedBy[s.id]!(e))
		)
		.map((s) => s.id);
}

/** A widget's name where Home talks about it: Daily with one item is that item ("Vitamin D"). */
export function widgetTitle(id: WidgetId, dailyNames: readonly string[] = []): string {
	return id === 'vitaminD' && dailyNames.length === 1 ? dailyNames[0] : WIDGETS[id].title;
}

/**
 * "Awake …" on the sleep widget: time since the last wake-up, and "yesterday"
 * when it was before midnight. Null from a day back: that is a gap in the record, not a
 * baby awake for 29 hours.
 */
export function awakeSince(woke: Ms | null, now: Ms): { ms: Ms; day: string | null } | null {
	if (woke === null || now - woke >= DAY) return null;
	return {
		ms: Math.max(0, now - woke),
		day: startOfDay(woke) === startOfDay(now) ? null : dayShort(woke, now)
	};
}

/**
 * One-tap buttons: a second tap on the same button within `ms` is taken as a
 * double tap, not a second entry. Returns whether this tap counts.
 */
export function tapGuard(ms = 1500) {
	let last: { key: string; at: Ms } | null = null;
	return (key: string, at: Ms): boolean => {
		if (last && last.key === key && at - last.at < ms && at >= last.at) return false;
		last = { key, at };
		return true;
	};
}

/** Today's number on an action widget and on its running card. `lead` is how many times ("4×"). */
export interface TodayStat {
	label: string;
	lead?: string;
	value?: string;
	counts?: { wet: number; dirty: number };
}

/**
 * Today's feeding: how many times and how much. There is room for two values,
 * so a mixed day says the bottle in the small label.
 */
export function feedToday(
	sum: { feeds: number; breastMs: Ms; bottleMl: number },
	feeding: FeedingType
): TodayStat {
	const lead = `${sum.feeds}×`;
	if (feeding === 'formula')
		return { label: t.widgets.feed.todayBottle, lead, value: `${sum.bottleMl} ml` };
	return {
		label:
			feeding === 'mixed' && sum.bottleMl
				? t.widgets.feed.todayMixed(sum.bottleMl)
				: t.widgets.feed.todayBreast,
		lead,
		value: duration(sum.breastMs)
	};
}
