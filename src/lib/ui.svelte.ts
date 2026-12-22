import { page } from '$app/state';
import type { JournalFilter } from './journalFilter';
import { onDay, startOfDay } from './format';
import { t } from './i18n';
import { store } from './store.svelte';
import type { BabyEvent, EventDataMap, EventType, Ms } from './types';

export type SheetView = 'grid' | EventType;
export type FeedTab = 'breast' | 'bottle' | 'pump';

/** Shared state for the add/edit bottom sheet. */
class UI {
	sheet = $state<SheetView | null>(null);
	editing = $state<BabyEvent | null>(null);
	/** True when the pane was reached from the grid (shows a back arrow). */
	fromGrid = $state(false);
	/** A new feed opens on this tab (the bottle button on Home). */
	feedTab = $state<FeedTab | null>(null);
	/** A new medicine entry opens filled in (a daily item ticked off on an earlier day). */
	medicine = $state<EventDataMap['medicine'] | null>(null);
	/** The Journal shows only this kind of entry; kept while switching tabs. */
	journalFilter = $state<JournalFilter | null>(null);
	/**
	 * How many app pages are behind this one in history, so a back button knows
	 * whether history.back() stays in the app (0 = opened directly, e.g. a cold start).
	 */
	depth = 0;

	open(
		view: SheetView,
		editing: BabyEvent | null = null,
		feedTab: FeedTab | null = null,
		medicine: EventDataMap['medicine'] | null = null
	) {
		// A viewer: nothing to add or edit.
		if (!store.canLog) return store.showToast(t.messages.toast.viewOnly);
		this.fromGrid = this.sheet === 'grid' && view !== 'grid';
		this.editing = editing;
		this.feedTab = feedTab;
		this.medicine = medicine;
		this.sheet = view;
	}

	back() {
		this.editing = null;
		this.feedTab = null;
		this.medicine = null;
		this.fromGrid = false;
		this.sheet = 'grid';
	}

	close() {
		this.sheet = null;
		this.editing = null;
		this.feedTab = null;
		this.medicine = null;
		this.fromGrid = false;
	}

	/**
	 * An earlier day is being looked at: new entries go there. Only on Home and
	 * the Journal, where that day is on the screen; a + pressed anywhere else means now,
	 * whatever day was left open there.
	 */
	get pastDay(): boolean {
		const route = page.route.id ?? '';
		const dayShown = route === '/' || route.startsWith('/journal');
		return dayShown && store.selectedDay < startOfDay(Date.now());
	}

	/**
	 * When a new entry happened, to start from: now, or the same clock time on
	 * the earlier day being looked at. The time editor then opens on that day.
	 */
	newTime(now: Ms = Date.now()): Ms {
		return this.pastDay ? onDay(store.selectedDay, now) : now;
	}
}

export const ui = new UI();
