// App data store. In demo mode it persists to localStorage; in cloud mode
// every mutation is applied locally first (instant UI, works offline) and
// mirrored to Firestore, and remote changes are merged in by `updatedAt`.
import * as cloud from './cloud';
import { duplicateTimers, mergeEvents, profilePatch } from './merge';
import { learnCycle } from './guidance/cycle';
import { feedSessions } from './guidance/feedSessions';
import { lookup, sleepCycleMin } from './guidance/tables';
import { addDays, ageDays, dayShort, startOfDay, time } from './format';
import { currentLang, setSexSource, t } from './i18n';
import { DEMO_KINDS, demoData, members as demoMembers, demoProfile, type DemoKind } from './mock';
import {
	readDarkHours,
	readDemo,
	readTheme,
	writeDarkHours,
	writeDemo,
	writeTheme,
	type Theme
} from './store/storage';
import { isFeed } from './types';
import type { BabyEvent, BabyProfile, EventOf, EventType, Member, Ms, Role, Side } from './types';

type NewEvent = {
	[K in EventType]: Omit<EventOf<K>, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>;
}[EventType];
export type { Theme };

interface Toast {
	id: number;
	message: string;
	undo?: () => void;
}

class BabyStore {
	mode = $state<'demo' | 'cloud'>('demo');
	workspaceId = $state<string | null>(null);
	/** Cloud mode: true once the workspace (baby profile) has loaded. */
	loaded = $state(true);
	events = $state<BabyEvent[]>([]);
	baby = $state<BabyProfile>(demoProfile(Date.now()));
	members = $state<Member[]>(demoMembers);
	me = $state('u1');
	/** Who started the family: stays in it, as a parent. */
	founder = $state('u1');
	/** The demo can be looked at as any role (Family and sharing in Settings). */
	demoRole = $state<Role>('parent');
	/** This phone's role in the family. Members from before roles are parents. */
	role = $derived<Role>(
		this.mode === 'demo'
			? this.demoRole
			: (this.members.find((c) => c.id === this.me)?.role ?? 'parent')
	);
	/** A parent and a caregiver log and edit entries; a viewer reads. */
	canLog = $derived(this.role !== 'viewer');
	/** Settings, export, inviting and sharing are the parents'. */
	canManage = $derived(this.role === 'parent');
	/** Set by the session: the workspace refused us (removed from the family). */
	onDenied: (() => void) | null = null;
	/** Per-device setting, not shared with the partner. */
	theme = $state<Theme>(readTheme());
	/** This phone's own dark hours for the Auto theme; null: the baby's night. */
	darkHours = $state<{ start: number; end: number } | null>(readDarkHours());
	selectedDay = $state(startOfDay(Date.now()));
	#today = startOfDay(Date.now());
	toast = $state<Toast | null>(null);

	/** Not deleted, newest first. */
	live = $derived(this.events.filter((e) => !e.deleted).toSorted((a, b) => b.start - a.start));
	activeSleep = $derived(
		this.live.find((e) => e.type === 'sleep' && e.end === null) as EventOf<'sleep'> | undefined
	);
	activeFeed = $derived(
		this.live.find((e) => isFeed(e) && e.end === null) as EventOf<'feed'> | undefined
	);
	activeTummy = $derived(
		this.live.find((e) => e.type === 'tummy' && e.end === null) as EventOf<'tummy'> | undefined
	);
	/** Pumping is logged as a feed kind but isn't one: it never counts here. */
	lastFeed = $derived(this.live.find(isFeed));
	/** Latest weighing, newest first in `live`. */
	lastWeight = $derived(
		this.live.find((e) => e.type === 'growth' && !!e.data.weightG) as EventOf<'growth'> | undefined
	);
	/**
	 * Start of the latest feeding session: the feed limit counts from here, so a
	 * top-up shortly after a feed doesn't push the limit later.
	 */
	feedAnchor = $derived(feedSessions(this.live.filter(isFeed).slice(0, 20)).at(-1)?.start ?? null);
	lastBreastFeed = $derived(
		this.live.find((e) => e.type === 'feed' && e.data.kind === 'breast') as
			EventOf<'feed'> | undefined
	);
	lastEndedSleep = $derived(
		this.live
			.filter((e) => e.type === 'sleep' && e.end !== null)
			.toSorted((a, b) => (b.end ?? 0) - (a.end ?? 0))[0] as EventOf<'sleep'> | undefined
	);
	/** Sleep-cycle length: learned from spontaneous wake-ups, else by age. */
	cycle = $derived(
		learnCycle(
			this.live,
			lookup(sleepCycleMin, ageDays(this.baby.birthDate, Date.now())),
			Date.now()
		)
	);
	/** The feed-limit settings, to spread into suggest(). */
	limit = $derived({
		maxFeedGapMin: this.baby.maxFeedGapMin,
		weightRegained: this.baby.weightRegained,
		birthWeightG: this.baby.birthWeightG,
		wakingReleased: this.baby.wakingReleased,
		feedLimit: this.baby.feedLimit,
		maxFeedGapNightMin: this.baby.maxFeedGapNightMin,
		nightStartHour: this.baby.nightStartHour,
		nightEndHour: this.baby.nightEndHour
	});
	/** Night hours, to spread into the sleep helpers. */
	night = $derived({
		nightStartHour: this.baby.nightStartHour,
		nightEndHour: this.baby.nightEndHour
	});
	lastDiaper = $derived(
		this.live.find((e) => e.type === 'diaper') as EventOf<'diaper'> | undefined
	);

	/** The sample family the demo began as, kept for a language switch. */
	#demoKind: DemoKind = 'newborn';
	#disconnect: (() => void) | null = null;
	/**
	 * The last profile known to be saved: on the server (cloud) or in this
	 * phone's storage (demo). A save writes only what differs from it, and a
	 * refused change is put back to it.
	 */
	#savedBaby: BabyProfile | null = null;

	#markSaved() {
		this.#savedBaby = JSON.parse(JSON.stringify(this.baby)) as BabyProfile;
	}

	// --- Modes ------------------------------------------------------------------

	useDemo() {
		this.#teardown();
		this.mode = 'demo';
		this.loaded = true;
		this.members = demoMembers;
		this.me = 'u1';
		this.founder = 'u1';
		const saved = readDemo();
		const kind = DEMO_KINDS.find((k) => k.value === saved?.kind)?.value ?? 'newborn';
		// The sample names and notes are text: after a language switch the demo
		// starts again in the new language (what was tried in it is sample data).
		if (saved?.lang && saved.lang !== currentLang()) return this.resetDemo(kind);
		if (saved) {
			this.#demoKind = kind;
			this.events = saved.events;
			this.baby = { ...demoProfile(Date.now()), ...saved.baby };
			this.#markSaved();
			return;
		}
		// none saved, or unreadable: fresh demo data
		this.resetDemo();
	}

	useCloud(workspaceId: string, uid: string) {
		this.#teardown();
		this.mode = 'cloud';
		this.workspaceId = workspaceId;
		this.me = uid;
		this.events = [];
		this.loaded = false;
		this.#savedBaby = null;
		this.selectedDay = startOfDay(Date.now());
		this.#disconnect = cloud.connect(workspaceId, {
			events: (incoming) => this.#merge(incoming),
			workspace: (ws) => {
				this.founder = ws.createdBy;
				this.baby = ws.baby;
				this.#markSaved();
				this.loaded = true;
				this.members = Object.entries(ws.members).map(([id, m]) => ({ id, ...m }));
			},
			error: (e) => {
				console.error(e);
				if ((e as { code?: string }).code === 'permission-denied') this.onDenied?.();
				else this.showToast(t.messages.toast.syncError);
			}
		});
	}

	#teardown() {
		this.#disconnect?.();
		this.#disconnect = null;
		this.workspaceId = null;
	}

	#merge(incoming: BabyEvent[]) {
		if (incoming.length === 0) return;
		this.events = mergeEvents(this.events, incoming);
		// Both parents started the same timer (e.g. offline): keep the earliest.
		for (const id of duplicateTimers(this.events, this.me)) {
			this.update(id, { deleted: true });
			this.showToast(t.messages.toast.timerElsewhere);
		}
	}

	// --- Queries ----------------------------------------------------------------

	member(id: string) {
		return this.members.find((c) => c.id === id);
	}

	/**
	 * Events that overlap the day starting at `dayStart`, newest first. One that
	 * ends exactly at midnight belongs to the day before only.
	 */
	eventsOn(dayStart: Ms, now = Date.now()): BabyEvent[] {
		const dayEnd = addDays(dayStart, 1);
		return this.live.filter(
			(e) => e.start < dayEnd && (e.start >= dayStart || (e.end ?? now) > dayStart)
		);
	}

	/** Side to start the next breastfeed on: opposite of where the last one ended. */
	nextSide(): Side {
		const f = this.lastBreastFeed;
		if (!f || f.data.kind !== 'breast' || f.data.segments.length === 0) return 'L';
		return f.data.segments[f.data.segments.length - 1].side === 'L' ? 'R' : 'L';
	}

	/** On each clock tick: if the selected day was today, follow it past midnight. */
	followToday(now: Ms) {
		const today = startOfDay(now);
		if (today === this.#today) return;
		if (this.selectedDay === this.#today) this.selectedDay = today;
		this.#today = today;
	}

	// --- Mutations --------------------------------------------------------------

	#readOnly() {
		if (this.canLog) return false;
		this.showToast(t.messages.toast.viewOnly);
		return true;
	}

	add(e: NewEvent, { toast = true } = {}): string {
		if (this.#readOnly()) return '';
		const now = Date.now();
		const id = crypto.randomUUID();
		this.events.push({ ...e, id, createdBy: this.me, createdAt: now, updatedAt: now } as BabyEvent);
		this.#commit(id);
		// Saved to another day than today: say which, it won't be in today's list.
		const when =
			startOfDay(e.start) === startOfDay(now) ? '' : `${dayShort(e.start, now)} ${time(e.start)}`;
		if (toast)
			this.showToast(when ? t.messages.toast.savedOn(when) : t.common.saved, () =>
				this.update(id, { deleted: true })
			);
		return id;
	}

	/**
	 * Save a finished entry that was changed in its sheet. Says so, names the day
	 * when it is not today (the entry may have left the list being looked at),
	 * and undo puts back what it was.
	 */
	edit(id: string, patch: Partial<BabyEvent>) {
		const e = this.events.find((x) => x.id === id);
		if (!e || this.#readOnly()) return;
		const before = { start: e.start, end: e.end, data: $state.snapshot(e.data), note: e.note };
		this.update(id, patch);
		const now = Date.now();
		const when =
			startOfDay(e.start) === startOfDay(now) ? '' : `${dayShort(e.start, now)} ${time(e.start)}`;
		this.showToast(when ? t.messages.toast.changeSavedOn(when) : t.messages.toast.changeSaved, () =>
			this.update(id, before as Partial<BabyEvent>)
		);
	}

	/**
	 * `fields`: save only these to the cloud (a running feed, which both phones
	 * may change at once). Without it the whole entry is saved.
	 */
	update(id: string, patch: Partial<BabyEvent>, fields?: (keyof BabyEvent)[]) {
		const e = this.events.find((x) => x.id === id);
		if (!e || this.#readOnly()) return;
		Object.assign(e, patch, { updatedAt: Date.now() });
		if (e.createdBy !== this.me || e.updatedBy) e.updatedBy = this.me;
		this.#commit(id, fields && e.updatedBy ? [...fields, 'updatedBy'] : fields);
	}

	remove(id: string) {
		if (this.#readOnly()) return;
		this.update(id, { deleted: true });
		this.showToast(t.common.deleted, () => this.update(id, { deleted: false }));
	}

	// --- Sleep timer ------------------------------------------------------------

	startSleep(at: Ms) {
		if (this.#readOnly()) return;
		if (this.activeSleep) return;
		const tummy = this.activeTummy;
		const tummyData = tummy?.data;
		this.#closeTummy(at);
		// Asleep at the breast: the feed is over. One of the two runs at a time.
		const feed = this.activeFeed;
		if (feed) this.#closeFeed(feed, at);
		const id = this.add({ type: 'sleep', start: at, end: null, data: {} }, { toast: false });
		// Undo takes the tap back: no sleep, and what it ended runs again (a feed paused).
		this.showToast(
			feed
				? t.messages.toast.sleepStartedFeedSaved
				: tummy
					? t.messages.toast.sleepStartedTummySaved
					: t.messages.toast.sleepStarted,
			() => {
				this.update(id, { deleted: true });
				if (feed) this.update(feed.id, { end: null }, ['end']);
				if (tummy) this.update(tummy.id, { end: null, data: tummyData });
			}
		);
	}

	/** End a running breastfeed at `at`, without a toast. */
	#closeFeed(f: EventOf<'feed'>, at: Ms) {
		if (f.data.kind !== 'breast') return;
		const running = f.data.segments.find((s) => s.end === null);
		if (running) running.end = Math.max(at, running.start);
		const end = Math.max(f.data.segments.at(-1)?.end ?? at, f.start);
		this.update(f.id, { end }, ['end', 'data']);
	}

	stopSleep(at: Ms, wokeBy?: 'self' | 'us') {
		if (this.#readOnly()) return;
		const s = this.activeSleep;
		if (!s) return;
		const before = s.data;
		this.update(s.id, { end: Math.max(at, s.start), data: { ...s.data, wokeBy } });
		// Undo also forgets how the baby woke, or a later end would count it for the cycle.
		this.showToast(t.messages.toast.sleepSaved, () =>
			this.update(s.id, { end: null, data: before })
		);
	}

	// --- Tummy time timer --------------------------------------------------------

	startTummy(at: Ms) {
		if (this.#readOnly()) return;
		if (this.activeTummy) return;
		// Not on the tummy while at the breast: the feed would keep running.
		if (this.activeFeed) return this.showToast(t.messages.toast.finishFeedFirst);
		const id = this.add({ type: 'tummy', start: at, end: null, data: {} }, { toast: false });
		this.showToast(t.messages.toast.tummyStarted, () => this.update(id, { deleted: true }));
	}

	// The running timers write only `data`, so a stop from the other phone survives.
	pauseTummy(at: Ms) {
		const e = this.activeTummy;
		if (!e || e.data.pausedAt !== undefined) return;
		this.update(e.id, { data: { ...e.data, pausedAt: at } }, ['data']);
	}

	resumeTummy(at: Ms) {
		const e = this.activeTummy;
		if (!e || e.data.pausedAt === undefined) return;
		const pausedMs = (e.data.pausedMs ?? 0) + Math.max(0, at - e.data.pausedAt);
		this.update(e.id, { data: { pausedMs } }, ['data']);
	}

	stopTummy(at: Ms) {
		if (this.#readOnly()) return;
		const e = this.activeTummy;
		if (!e) return;
		const before = e.data;
		this.#closeTummy(at);
		this.showToast(t.messages.toast.tummySaved, () =>
			this.update(e.id, { end: null, data: before })
		);
	}

	#closeTummy(at: Ms) {
		const e = this.activeTummy;
		if (!e) return;
		// Finished during a pause: it ended when the pause began.
		const end = Math.max(e.data.pausedAt ?? at, e.start);
		const data = e.data.pausedMs ? { pausedMs: e.data.pausedMs } : {};
		this.update(e.id, { end, data });
	}

	/** Wake at the end of cycle `k`, or at the suggested one with null. */
	setWakeCycle(k: number | null) {
		const s = this.activeSleep;
		if (!s) return;
		const data = { ...s.data };
		if (k === null) delete data.wakeCycle;
		else data.wakeCycle = k;
		this.update(s.id, { data }, ['data']);
	}

	/** "Discard" on a running timer: deleted, with the same undo as any entry. */
	discardActive(id: string) {
		this.remove(id);
	}

	// --- Breastfeeding timer ----------------------------------------------------

	/** Start or switch to `side`. Creates the shared running feed if needed. */
	startSide(side: Side, at = Date.now()) {
		if (this.#readOnly()) return;
		const f = this.activeFeed;
		if (!f) {
			// A feed ends tummy time.
			const tummy = this.activeTummy;
			const tummyData = tummy?.data;
			this.#closeTummy(at);
			// The baby is awake to feed: a running sleep ends here. How they woke isn't known.
			const slept = this.activeSleep;
			if (slept) {
				const data = { ...slept.data };
				delete data.wokeBy;
				this.update(slept.id, { end: Math.max(at, slept.start), data });
			}
			const id = this.add(
				{
					type: 'feed',
					start: at,
					end: null,
					data: { kind: 'breast', segments: [{ side, start: at, end: null }] }
				},
				{ toast: false }
			);
			// Undo takes the tap back: no feed, and what it ended runs again.
			this.showToast(
				slept
					? t.messages.toast.sleepSavedFeedRunning
					: tummy
						? t.messages.toast.feedStartedTummySaved
						: t.messages.toast.feedStarted,
				() => {
					this.update(id, { deleted: true });
					if (slept) this.update(slept.id, { end: null });
					if (tummy) this.update(tummy.id, { end: null, data: tummyData });
				}
			);
			return;
		}
		if (f.data.kind !== 'breast') return;
		const running = f.data.segments.find((s) => s.end === null);
		if (running?.side === side) return;
		if (running) running.end = at;
		f.data.segments.push({ side, start: at, end: null });
		this.update(f.id, {}, ['data']);
	}

	/** Move the start of a running breastfeed (forgot to start the timer). */
	setFeedStart(at: Ms) {
		if (this.#readOnly()) return;
		const f = this.activeFeed;
		if (!f || f.data.kind !== 'breast' || f.data.segments.length === 0) return;
		const first = f.data.segments[0];
		// Not in the future, and not past the end of the first side.
		const start = Math.min(at, first.end ?? Date.now());
		first.start = start;
		this.update(f.id, { start }, ['start', 'data']);
	}

	pauseFeed(at = Date.now()) {
		if (this.#readOnly()) return;
		const f = this.activeFeed;
		if (!f || f.data.kind !== 'breast') return;
		const running = f.data.segments.find((s) => s.end === null);
		if (running) running.end = at;
		this.update(f.id, {}, ['data']);
	}

	finishFeed(at = Date.now()) {
		if (this.#readOnly()) return;
		const f = this.activeFeed;
		if (!f || f.data.kind !== 'breast') return;
		// Close the running side here; the cloud gets only `end`, so a side the
		// other phone switched to meanwhile isn't overwritten (closeSegments
		// ends it with the feed).
		const running = f.data.segments.find((s) => s.end === null);
		// An end set back in time (nobody pressed Done) can't precede the side.
		if (running) running.end = Math.max(at, running.start);
		const end = f.data.segments.at(-1)?.end ?? at;
		this.update(f.id, { end }, ['end']);
		this.showToast(t.messages.toast.feedSaved, () => this.update(f.id, { end: null }, ['end']));
	}

	// --- Misc -------------------------------------------------------------------

	showToast(message: string, undo?: () => void) {
		const id = Date.now() + Math.random();
		this.toast = { id, message, undo };
		setTimeout(() => {
			if (this.toast?.id === id) this.toast = null;
		}, 5000);
	}

	/** Callers change `baby` first, then call this. */
	saveProfile() {
		if (!this.canManage) {
			// Refused: the change must not stay on this phone as if it were saved.
			if (this.#savedBaby) this.baby = JSON.parse(JSON.stringify(this.#savedBaby));
			return this.showToast(t.messages.toast.parentsOnly);
		}
		if (this.mode === 'cloud' && this.workspaceId) {
			const patch = profilePatch(this.#savedBaby ?? {}, this.baby);
			this.#markSaved();
			if (Object.keys(patch.set).length === 0 && patch.remove.length === 0) return;
			cloud.putProfile(this.workspaceId, patch).catch((e) => {
				console.error(e);
				this.showToast(t.messages.toast.settingsFailed);
			});
		} else {
			this.#markSaved();
			this.#saveDemo();
		}
	}

	/**
	 * The entries as they are right now, deleted ones included. In a family they
	 * are read from the server, so a phone that hasn't caught up yet can't take
	 * an entry for missing and overwrite it.
	 */
	async currentEvents(): Promise<BabyEvent[]> {
		if (this.mode === 'cloud' && this.workspaceId) return cloud.fetchEvents(this.workspaceId);
		return $state.snapshot(this.events) as BabyEvent[];
	}

	/**
	 * Write the entries of a restore (see planRestore in backup.ts) and, when
	 * given, the profile from the backup. In a family it waits for the server and
	 * throws when a request fails; what was written before that stays.
	 */
	async restore(write: BabyEvent[], baby: BabyProfile | null, progress?: (done: number) => void) {
		if (!this.canManage) return this.showToast(t.messages.toast.parentsOnly);
		if (this.mode === 'cloud' && this.workspaceId) {
			// The listener brings them back into `events`, like any other change.
			await cloud.putEvents(this.workspaceId, write, progress);
		} else {
			this.events = mergeEvents(this.events, write);
			this.#saveDemo();
		}
		if (baby) {
			this.baby = baby;
			this.saveProfile();
		}
	}

	setTheme(theme: Theme) {
		this.theme = theme;
		writeTheme(theme);
	}

	setDarkHours(hours: { start: number; end: number } | null) {
		this.darkHours = hours;
		writeDarkHours(hours);
	}

	/** Fresh sample data: the newborn, an older baby, or a family that just started. */
	resetDemo(kind: DemoKind = 'newborn') {
		const now = Date.now();
		const data = demoData(kind, now);
		this.#demoKind = kind;
		this.events = data.events;
		this.baby = data.baby;
		this.#markSaved();
		this.selectedDay = startOfDay(now);
		this.#saveDemo();
	}

	#commit(id: string, fields?: (keyof BabyEvent)[]) {
		if (this.mode === 'cloud' && this.workspaceId) {
			const e = this.events.find((x) => x.id === id);
			if (!e) return;
			// Not awaited: offline writes stay queued until the connection returns.
			const write = fields
				? cloud.patchEvent(this.workspaceId, e, fields)
				: cloud.putEvent(this.workspaceId, e);
			write.catch((err) => {
				console.error(err);
				this.showToast(t.messages.toast.entryFailed);
			});
		} else {
			this.#saveDemo();
		}
	}

	#saveDemo() {
		if (this.mode !== 'demo' || typeof localStorage === 'undefined') return;
		writeDemo({
			events: this.events,
			baby: this.baby,
			kind: this.#demoKind,
			lang: currentLang()
		});
	}
}

export const store = new BabyStore();
// Gendered UI strings follow the baby (i18n.ts can't import the store).
setSexSource(() => store.baby.sex);
