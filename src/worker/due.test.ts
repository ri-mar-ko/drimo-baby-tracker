import { describe, expect, it } from 'vitest';
import type { Reminder } from '../lib/reminders';
import { MAX_DEVICES, due, heartbeat, type Device, type PushDoc } from './due';

const MIN = 60_000;
const t0 = Date.UTC(2026, 9, 30, 10, 0);
const sub = { endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' };
const feed: Reminder = { key: `feed:${t0}`, kind: 'feed', at: t0, title: 'T', body: 'B' };
const wake: Reminder = { key: `wake:s:${t0}`, kind: 'wake', at: t0, title: 'W', body: 'B' };

function device(over: Partial<Device> = {}): Device {
	return { uid: 'u1', sub, leads: { wake: 10, feed: 15, timer: 0 }, ...over };
}

describe('due', () => {
	it('sends a reminder once its lead time has come', () => {
		const doc: PushDoc = { items: [feed], devices: { d1: device() } };
		expect(due(doc, t0 - 16 * MIN).sends).toEqual([]);
		const { sends } = due(doc, t0 - 15 * MIN);
		expect(sends).toEqual([
			{ device: 'd1', key: feed.key, sub, message: { title: 'T', body: 'B', tag: 'feed' } }
		]);
	});

	it('uses each phone’s own lead and skips kinds switched off', () => {
		const doc: PushDoc = {
			items: [feed, wake],
			devices: {
				d1: device(),
				d2: device({ leads: { wake: null, feed: 0, timer: 0 } })
			}
		};
		expect(due(doc, t0 - 12 * MIN).sends.map((s) => `${s.device} ${s.key}`)).toEqual([
			`d1 ${feed.key}`
		]);
		expect(due(doc, t0).sends.map((s) => `${s.device} ${s.key}`)).toEqual([
			`d1 ${feed.key}`,
			`d1 ${wake.key}`,
			`d2 ${feed.key}`
		]);
	});

	it('does not repeat what was sent and forgets keys no longer planned', () => {
		const doc: PushDoc = {
			items: [feed],
			devices: { d1: device() },
			sent: { d1: { [feed.key]: t0, 'feed:old': t0 - 200 * MIN } }
		};
		const r = due(doc, t0);
		expect(r.sends).toEqual([]);
		expect(r.sent).toEqual({ d1: { [feed.key]: t0 } });
	});

	it('drops reminders that are too late', () => {
		const doc: PushDoc = { items: [feed], devices: { d1: device() } };
		// Due at t0 − 15 min (feed lead): still sent 19 min later, not 21.
		expect(due(doc, t0 + 4 * MIN).sends).toHaveLength(1);
		expect(due(doc, t0 + 6 * MIN).sends).toEqual([]);
	});

	it('gives each daily item its own notification, so two at once both show', () => {
		const d = (id: string): Reminder => ({
			key: `daily:${id}:${t0}`,
			kind: 'daily',
			at: t0,
			title: id,
			body: 'B'
		});
		const doc: PushDoc = {
			items: [d('vitaminD'), d('a1'), feed],
			devices: { d1: device({ leads: { daily: 0, feed: 0 } }) }
		};
		expect(due(doc, t0).sends.map((s) => s.message.tag)).toEqual([
			`daily:vitaminD:${t0}`,
			`daily:a1:${t0}`,
			'feed'
		]);
	});

	it('serves no more phones than a family can have', () => {
		const devices = Object.fromEntries(
			Array.from({ length: MAX_DEVICES + 5 }, (_, i) => [`d${i}`, device()])
		);
		const { sends } = due({ items: [feed], devices }, t0 - 15 * MIN);
		expect(sends).toHaveLength(MAX_DEVICES);
	});

	it('skips a phone under a name the app would not give it', () => {
		const devices = { 'a.b': device(), 'x`y': device(), d1: device() };
		const { sends, sent } = due({ items: [feed], devices }, t0 - 15 * MIN);
		expect(sends.map((s) => s.device)).toEqual(['d1']);
		expect(Object.keys(sent)).toEqual(['d1']);
	});

	it('skips phones with notifications off', () => {
		const doc: PushDoc = { items: [feed], devices: { d1: device({ sub: null }) } };
		expect(due(doc, t0).sends).toEqual([]);
	});

	it('sends a test once', () => {
		const doc: PushDoc = { devices: { d1: device({ test: t0 }) } };
		const first = due(doc, t0 + MIN);
		expect(first.sends.map((s) => s.message.tag)).toEqual(['test']);
		const again = due({ ...doc, sent: { d1: { [`test:${t0}`]: t0 + MIN } } }, t0 + 2 * MIN);
		expect(again.sends).toEqual([]);
		expect(again.sent).toEqual({ d1: { [`test:${t0}`]: t0 + MIN } });
	});
});

describe('language', () => {
	const texts = {
		en: { title: 'Feed', body: 'By noon' },
		sk: { title: 'Kŕmenie', body: 'Do obeda' }
	};
	const doc = (lang?: 'en' | 'sk', withTexts = true): PushDoc => ({
		items: [{ ...feed, ...(withTexts && { texts }) }],
		devices: { d1: device({ lang, test: t0 }) }
	});
	const messages = (d: PushDoc) =>
		due(d, t0).sends.map((s) => `${s.message.title} / ${s.message.body}`);

	it('sends each phone the text in its own language', () => {
		expect(messages(doc('en'))).toEqual([
			'Notifications are working / This is what a reminder will look like.',
			'Feed / By noon'
		]);
		expect(messages(doc('sk'))).toEqual([
			'Upozornenia fungujú / Takto bude vyzerať pripomienka.',
			'Kŕmenie / Do obeda'
		]);
	});

	it('sends the test notification in English to a device without a language', () => {
		expect(messages(doc(undefined))[0]).toBe(
			'Notifications are working / This is what a reminder will look like.'
		);
	});

	it('falls back to the planning phone’s text for an older phone or an older plan', () => {
		expect(messages(doc(undefined))[1]).toBe('T / B');
		expect(messages(doc('en', false))[1]).toBe('T / B');
	});
});

describe('heartbeat', () => {
	it('is written at first, then every 10 minutes', () => {
		expect(heartbeat(undefined, t0, undefined)).toEqual({ at: t0, error: null });
		expect(heartbeat({ at: t0, error: null }, t0 + 9 * MIN, undefined)).toBeNull();
		expect(heartbeat({ at: t0, error: null }, t0 + 10 * MIN, null)).toEqual({
			at: t0 + 10 * MIN,
			error: null
		});
	});

	it('records a send error at once and clears it once sending works', () => {
		const failed = heartbeat({ at: t0, error: null }, t0 + MIN, 'push 403');
		expect(failed).toEqual({ at: t0 + MIN, error: 'push 403' });
		// A run without sends keeps the error.
		expect(heartbeat(failed!, t0 + 11 * MIN, undefined)).toEqual({
			at: t0 + 11 * MIN,
			error: 'push 403'
		});
		expect(heartbeat(failed!, t0 + 2 * MIN, null)).toEqual({ at: t0 + 2 * MIN, error: null });
	});
});
