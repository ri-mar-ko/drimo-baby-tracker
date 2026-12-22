// Which reminders to send now, per phone. Pure, so it's easy to test.
import type { Lang } from '../lib/i18n';
import { reminders as en } from '../lib/i18n/en/reminders';
import { reminders as sk } from '../lib/i18n/sk/reminders';
import type { Leads, Reminder } from '../lib/reminders';
import type { Subscription } from './webpush';

/** The cron's own text: the test notification. Reminder texts come from the phones. */
const testText: Record<Lang, { title: string; body: string }> = { en: en.test, sk: sk.test };

/** One family's `push/{wid}` document. */
export interface PushDoc {
	/** Newest `updatedAt` among the events the items were planned from. */
	basis?: number;
	items?: Reminder[];
	devices?: Record<string, Device>;
	/** Per phone: reminder key → when it was sent. */
	sent?: Record<string, Record<string, number>>;
	cron?: Heartbeat;
}

/** The cron's sign of life, so the phones can warn when reminders stop. */
export interface Heartbeat {
	at: number;
	/** Why the last attempt to send failed; null once sending works. */
	error: string | null;
}

export interface Device {
	uid: string;
	/** null once notifications are switched off on that phone. */
	sub: Subscription | null;
	/** A phone on an older version doesn't know the newer kinds. */
	leads: Partial<Leads>;
	/** The phone's language; a device saved without one reads English. */
	lang?: Lang;
	/** "Send a test" was tapped at this time. */
	test?: number | null;
}

export interface Message {
	title: string;
	body: string;
	tag: string;
}

export interface Send {
	device: string;
	key: string;
	sub: Subscription;
	message: Message;
}

const MIN = 60_000;
/** A reminder this late is dropped (the cron was down, or a phone came back online late). */
export const LATE = 20 * MIN;

/** How often the heartbeat is refreshed; phones warn after a few missed ones. */
export const HEARTBEAT = 10 * MIN;

/**
 * The heartbeat to write, or null to leave it. `error` is undefined when this
 * run sent nothing, so it says nothing about whether sending works.
 */
export function heartbeat(
	prev: Heartbeat | undefined,
	now: number,
	error: string | null | undefined
): Heartbeat | null {
	const next = { at: now, error: error === undefined ? (prev?.error ?? null) : error };
	if (prev && now - prev.at < HEARTBEAT && next.error === prev.error) return null;
	return next;
}

export const MAX_DEVICES = 16;

export function due(
	doc: PushDoc,
	now: number
): { sends: Send[]; sent: Record<string, Record<string, number>> } {
	const items = doc.items ?? [];
	const sends: Send[] = [];
	const sent: Record<string, Record<string, number>> = {};

	// The rules allow a family 16 phones; no more are served than that. An id the
	// app didn't make (it makes plain ones) could not be written back as a field.
	const phones = Object.entries(doc.devices ?? {}).filter(([id]) => /^[A-Za-z_]\w*$/.test(id));
	for (const [id, dev] of phones.slice(0, MAX_DEVICES)) {
		const before = doc.sent?.[id] ?? {};
		const testKey = dev.test ? `test:${dev.test}` : null;
		// Forget keys that are no longer planned, so the map stays small.
		sent[id] = Object.fromEntries(
			Object.entries(before).filter(([k]) => k === testKey || items.some((it) => it.key === k))
		);
		if (!dev.sub) continue;

		if (testKey && !before[testKey] && now - dev.test! < LATE) {
			sends.push({
				device: id,
				key: testKey,
				sub: dev.sub,
				message: { ...(testText[dev.lang ?? 'en'] ?? testText.en), tag: 'test' }
			});
		}
		for (const it of items) {
			const lead = dev.leads?.[it.kind];
			if (lead === null || lead === undefined || before[it.key]) continue;
			const at = it.at - lead * MIN;
			if (at > now || now - at > LATE) continue;
			// In the phone's own language; a plan or a phone from an older version
			// has only the text of the phone that planned it.
			const text = (dev.lang && it.texts?.[dev.lang]) || it;
			sends.push({
				device: id,
				key: it.key,
				sub: dev.sub,
				// One notification per kind replaces the older one, but each daily item
				// keeps its own, or two due at 08:00 would show as one.
				message: { title: text.title, body: text.body, tag: it.kind === 'daily' ? it.key : it.kind }
			});
		}
	}
	return { sends, sent };
}
