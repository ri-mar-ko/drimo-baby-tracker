// Push reminders on this phone: permission, the push subscription and its own
// lead times. Also publishes the family's planned reminders whenever the data
// behind them changes; the Cloudflare cron (src/worker) sends them.
import type { Heartbeat } from '../worker/due';
import * as cloud from './cloud';
import { dailyPlan } from './daily';
import { HOUR, MIN, ageDays, time } from './format';
import { currentLang, t } from './i18n';
import {
	DEFAULT_LEADS,
	NAP_FOR_MIN,
	planReminders,
	type Leads,
	type ReminderKind
} from './reminders';
import { capPlan, usual } from './guidance/usual';
import { startsAtNight } from './sleepNight';
import { store } from './store.svelte';

/**
 * Public half of the VAPID key pair, from .env; the private half is a Worker
 * secret. Without it this build has no push reminders.
 */
const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ?? '';
const KEY = 'drimo-push';
/** The cron refreshes its heartbeat every 10 min; this late means it stopped. */
const STALE = 25 * MIN;

interface Saved {
	/** This phone in push/{wid}.devices; a plain identifier, so it works in field paths. */
	id: string;
	on: boolean;
	leads: Leads;
}

function load(): Saved {
	try {
		const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Saved;
		return { ...s, leads: { ...DEFAULT_LEADS, ...s.leads } };
	} catch {
		const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
			b.toString(16).padStart(2, '0')
		).join('');
		return { id: `d${hex}`, on: false, leads: DEFAULT_LEADS };
	}
}

function fromB64url(s: string) {
	const bin = atob(s.replaceAll('-', '+').replaceAll('_', '/'));
	return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

class Push {
	readonly supported =
		VAPID_PUBLIC_KEY !== '' &&
		typeof window !== 'undefined' &&
		'serviceWorker' in navigator &&
		'PushManager' in window &&
		'Notification' in window;
	#id = '';
	on = $state(false);
	leads = $state<Leads>(DEFAULT_LEADS);
	permission = $state<NotificationPermission>('default');
	busy = $state(false);
	/** Latest heartbeat of the push cron, while it's being watched. */
	beat = $state<{ cron: Heartbeat | null; fromServer: boolean } | null>(null);
	#published = '';

	constructor() {
		if (!this.supported) return;
		const s = load();
		this.#id = s.id;
		this.on = s.on;
		this.leads = s.leads;
		this.permission = Notification.permission;
		this.#save();
	}

	#save() {
		localStorage.setItem(KEY, JSON.stringify({ id: this.#id, on: this.on, leads: this.leads }));
	}

	#put(d: Partial<cloud.PushDevice>) {
		if (store.mode !== 'cloud' || !store.workspaceId) return;
		// Not awaited: queued while offline like every other write.
		cloud.putDevice(store.workspaceId, this.#id, d).catch((e) => {
			console.error(e);
			store.showToast(t.reminders.push.saveFailed);
		});
	}

	async #subscription() {
		const reg = await navigator.serviceWorker.ready;
		const sub =
			(await reg.pushManager.getSubscription()) ??
			(await reg.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: fromB64url(VAPID_PUBLIC_KEY)
			}));
		const json = sub.toJSON();
		return { endpoint: sub.endpoint, p256dh: json.keys!.p256dh, auth: json.keys!.auth };
	}

	async enable() {
		this.busy = true;
		try {
			this.permission = await Notification.requestPermission();
			if (this.permission !== 'granted') return;
			this.#put({
				uid: store.me,
				sub: await this.#subscription(),
				leads: this.leads,
				lang: currentLang()
			});
			this.on = true;
			this.#save();
		} catch (e) {
			console.error(e);
			store.showToast(t.reminders.push.enableFailed);
		} finally {
			this.busy = false;
		}
	}

	/** Off the family's list: a family has room for 16 phones, and old ones must not fill it. */
	#drop() {
		if (store.mode !== 'cloud' || !store.workspaceId) return;
		cloud.dropDevice(store.workspaceId, this.#id).catch((e) => console.warn('drop device', e));
	}

	async disable() {
		this.on = false;
		this.#save();
		this.#drop();
		const reg = await navigator.serviceWorker.ready;
		await (await reg.pushManager.getSubscription())?.unsubscribe();
	}

	setLead(kind: ReminderKind, lead: number | null) {
		this.leads = { ...this.leads, [kind]: lead };
		this.#save();
		this.#put({ leads: this.leads });
	}

	test() {
		this.#put({ test: Date.now() });
		store.showToast(t.reminders.push.testSent);
	}

	/** On start: the browser may have replaced the subscription, or the permission was revoked. */
	async refresh() {
		if (!this.supported || !this.on) return;
		this.permission = Notification.permission;
		if (this.permission !== 'granted') {
			this.on = false;
			this.#save();
			this.#drop();
			return;
		}
		try {
			this.#put({
				uid: store.me,
				sub: await this.#subscription(),
				leads: this.leads,
				lang: currentLang()
			});
		} catch (e) {
			console.error(e);
		}
	}

	/** Follow the cron's heartbeat; returns the stop function. */
	watch(wid: string) {
		const stop = cloud.watchHeartbeat(
			wid,
			(cron, fromServer) => (this.beat = { cron, fromServer })
		);
		return () => {
			stop();
			this.beat = null;
		};
	}

	/** A warning for Home when reminders on this phone can't be relied on. */
	problem(now: number): { id: string; title: string; text: string } | null {
		const cron = this.beat?.fromServer ? this.beat.cron : null;
		if (!this.on || !cron) return null;
		if (now - cron.at > STALE)
			return {
				id: `push-stale-${cron.at}`,
				title: t.reminders.push.stale.title,
				text: t.reminders.push.stale.text(time(cron.at))
			};
		if (cron.error)
			return {
				id: `push-error-${cron.error}`,
				title: t.reminders.push.error.title,
				text: t.reminders.push.error.text(cron.error)
			};
		return null;
	}

	/** Write the planned reminders when they differ from what this phone last wrote. */
	publish() {
		if (store.mode !== 'cloud' || !store.workspaceId || !store.loaded) return;
		if (store.events.length === 0) return;
		// A viewer's phone only receives: the rules take the plan from those who log.
		if (!store.canLog) return;
		const now = Date.now();
		const feed = store.activeFeed;
		const active = store.activeSleep;
		const age = ageDays(store.baby.birthDate, now);
		const { nightStartHour, nightEndHour, napCapMin, morningWakeMin } = store.baby;
		const items = planReminders({
			now,
			ageDays: age,
			feedAnchor: store.feedAnchor,
			...store.limit,
			cycleMin: store.cycle.minutes,
			sleep: active
				? {
						id: active.id,
						start: active.start,
						wakeCycle: active.data.wakeCycle,
						// An evening sleep that would still run at night is the night, even
						// when it began before the night hours: no "forgotten timer" at midnight.
						night:
							startsAtNight(active.start, nightStartHour, nightEndHour) ||
							startsAtNight(active.start + NAP_FOR_MIN * MIN, nightStartHour, nightEndHour)
					}
				: null,
			cap: active
				? capPlan({
						sleepStart: active.start,
						now,
						cycleMin: store.cycle.minutes,
						nightStartHour,
						nightEndHour,
						napCapMin,
						morningWakeMin
					})
				: null,
			daily: dailyPlan(store.live, now, store.baby.enabledTypes, store.baby.dailyItems),
			// Worked out only where someone asked for the reminder.
			usualAsleepAt:
				!active && this.leads.soon !== null
					? (usual({ events: store.live, now, ageDays: age, nightStartHour, nightEndHour })
							.asleepAround?.at ?? null)
					: null,
			feed: feed?.data.kind === 'breast' ? { id: feed.id, segments: feed.data.segments } : null
		});
		// Clocks differ between phones, so not capped at this phone's now (a plan
		// below the stored basis is refused); only kept inside what the rules
		// allow, which is a day ahead.
		const basis = Math.min(
			now + 12 * HOUR,
			store.events.reduce((m, e) => Math.max(m, e.updatedAt), 0)
		);
		const json = JSON.stringify([store.workspaceId, items]);
		if (json === this.#published) return;
		this.#published = json;
		cloud.putReminders(store.workspaceId, items, basis).catch((e) => {
			// Usually the rules turning down a stale plan; the next change writes again.
			console.warn('reminders', e);
			this.#published = '';
		});
	}
}

export const push = new Push();
