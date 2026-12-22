// What every card of Home reads for the selected day: the minute, the day's
// entries and totals, the last seven days, the baby's age and, while the baby is
// awake, what comes next. HomeWidgets makes one and hands it to each card.
import { resolve } from '$app/paths';
import { clock } from '#lib/clock.svelte.ts';
import { MIN, addDays, ageDays, startOfDay } from '#lib/format.ts';
import { suggest } from '#lib/guidance/suggest.ts';
import { tapGuard, type WidgetDef } from '#lib/homeWidgets.ts';
import { focusQuery, slugFor, type FocusType } from '#lib/periods.ts';
import { daySummary } from '#lib/stats.ts';
import { store } from '#lib/store.svelte.ts';

/** What HomeWidgets passes on to the Widget of every card, the same for all. */
export interface CardBase {
	def: WidgetDef;
	editing: boolean;
	hidden: boolean;
	lifted: boolean;
	onedit: () => void;
	ontoggle: () => void;
	ongrab: ((e: PointerEvent) => void) | undefined;
}

export class HomeDay {
	#day: () => number;

	constructor(day: () => number) {
		this.#day = day;
	}

	/** The selected day (its start). */
	get day() {
		return this.#day();
	}

	now = $derived(Math.floor(clock.now / MIN) * MIN);
	isToday = $derived(this.day === startOfDay(this.now));
	// A viewer sees the day; the one-tap buttons are for those who log.
	acting = $derived(this.isToday && store.canLog);
	events = $derived(store.eventsOn(this.day, this.now));
	night = $derived([store.baby.nightStartHour, store.baby.nightEndHour] as const);
	#summary = (d: number) =>
		daySummary(store.eventsOn(d, this.now), d, Math.min(this.now, addDays(d, 1)), ...this.night);
	sum = $derived(this.#summary(this.day));
	/** The 7 days ending on the selected one, oldest first. */
	week = $derived(Array.from({ length: 7 }, (_, i) => this.#summary(addDays(this.day, i - 6))));
	age = $derived(ageDays(store.baby.birthDate, this.day));
	// A past day with nothing logged reads "no entries", not a row of zeros.
	blank = $derived(!this.isToday && this.events.length === 0);
	href = (type: FocusType) =>
		resolve('/overview/[type]', { type: slugFor(type) }) + focusQuery('day', this.day);
	// `now` is cut to the minute, and an entry saved this minute still counts.
	inDay = (ms: number) => ms >= this.day && ms < addDays(this.day, 1) && ms < this.now + MIN;
	// A quick second tap on the same button is a double tap, not a second diaper.
	firstTap = tapGuard();

	// --- what comes next (awake) ----------------------------------------------------

	awake = $derived(this.isToday && !store.activeSleep && !store.activeFeed);
	// The feed limit and, if the baby fell asleep right now, when to wake: the end
	// of the last full sleep cycle before the limit.
	plan = $derived.by(() => {
		if (!this.awake || !store.lastFeed) return null;
		const input = {
			ageDays: this.age,
			now: this.now,
			lastFeedStart: store.feedAnchor,
			lastWake: null,
			...store.limit,
			cycleMin: store.cycle.minutes
		};
		// Awake, the limit goes by the feed, the same as the feed reminder does.
		const whileUp = suggest({ ...input, sleepStart: null });
		// A sleep started now could be a night sleep with its own gap, or none.
		const sleeping = suggest({ ...input, sleepStart: this.now }).sleep;
		// No limit now (switched off, or a night feed with a daytime-only limit).
		if (whileUp.latest === null) return null;
		return {
			latest: whileUp.latest,
			late: this.now > whileUp.latest,
			wake: sleeping && sleeping.suggested > this.now ? sleeping.window : null
		};
	});
}
