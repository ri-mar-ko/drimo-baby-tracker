// The reminder cron (src/worker/cron.ts) against the Firestore emulator: what
// it reads, what it sends and what it writes back, through the same REST calls
// it makes to the real service. The push services are stood in for; everything
// else is real. Run with `pnpm test:rules`.
import { createECDH, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { run, type CronEnv } from '../../src/worker/cron';
import { b64url } from '../../src/worker/webpush';

const PROJECT = 'demo-drimo';
const W = 'fam';
let env: RulesTestEnvironment;
let cron: CronEnv;
/** Requests the cron made to push services: address → how often. */
let pushed: Record<string, number>;

/** A phone's push subscription with real keys; the address decides the push service's answer. */
function phone(endpoint: string) {
	const keys = createECDH('prime256v1');
	keys.generateKeys();
	return {
		endpoint,
		p256dh: b64url.encode(keys.getPublicKey()),
		auth: b64url.encode(randomBytes(16))
	};
}

const seed = (data: Record<string, unknown>) =>
	env.withSecurityRulesDisabled((ctx) =>
		setDoc(doc(ctx.firestore() as unknown as Firestore, 'push', W), data)
	);
/** The push document as stored; loosely typed, the tests name what they expect. */
interface Stored {
	items?: unknown[];
	basis?: number;
	devices: Record<string, { sub: { endpoint: string } }>;
	sent: Record<string, Record<string, number>>;
	cron: { at: number; error: string | null };
}
const stored = async () => {
	let data = {} as Stored;
	await env.withSecurityRulesDisabled(async (ctx) => {
		data = ((await getDoc(doc(ctx.firestore() as unknown as Firestore, 'push', W))).data() ??
			{}) as Stored;
	});
	return data;
};

beforeAll(async () => {
	env = await initializeTestEnvironment({
		projectId: PROJECT,
		firestore: { rules: readFileSync('firestore.rules', 'utf8') }
	});
	const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
		'sign'
	]);
	cron = {
		// Never used against the emulator, which takes any caller for the owner.
		FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
			project_id: PROJECT,
			client_email: 'cron@example.com',
			private_key: ''
		}),
		VAPID_PRIVATE_KEY: JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey)),
		VAPID_SUBJECT: 'https://drimo.example.com',
		FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
	};
});
beforeEach(async () => {
	await env.clearFirestore();
	pushed = {};
	const real = globalThis.fetch;
	vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
		const url = String(input instanceof Request ? input.url : input);
		if (!url.includes('push.example.com')) return real(input, init);
		pushed[url] = (pushed[url] ?? 0) + 1;
		const status = url.includes('/gone/') ? 410 : url.includes('/broken/') ? 500 : 201;
		return Promise.resolve(new Response(status === 500 ? 'no' : null, { status }));
	});
});
afterEach(() => vi.unstubAllGlobals());
afterAll(() => env.cleanup());

const now = Date.now();
const feed = { key: 'feed:1', kind: 'feed', at: now - 30_000, title: 'Feed', body: 'by 14:30' };
const device = (endpoint: string) => ({ uid: 'u1', sub: phone(endpoint), leads: { feed: 0 } });

describe('the reminder cron against Firestore', () => {
	test('sends what is due once, and notes it per phone', async () => {
		await seed({
			items: [feed],
			basis: 5,
			devices: { d1: device('https://push.example.com/ok/1') }
		});
		await run(cron);
		expect(pushed).toEqual({ 'https://push.example.com/ok/1': 1 });
		const after = await stored();
		expect(after.sent.d1['feed:1']).toBeTypeOf('number');
		expect(after.cron).toMatchObject({ error: null });
		expect(after.cron.at).toBeTypeOf('number');
		// What the phones wrote is left as it was.
		expect(after.items).toEqual([feed]);
		expect(after.basis).toBe(5);
		expect(after.devices.d1.sub.endpoint).toBe('https://push.example.com/ok/1');

		await run(cron);
		expect(pushed).toEqual({ 'https://push.example.com/ok/1': 1 });
	});

	test('takes a phone off the list when its subscription has ended', async () => {
		await seed({
			items: [feed],
			basis: 5,
			devices: {
				d1: device('https://push.example.com/ok/1'),
				d2: device('https://push.example.com/gone/2')
			},
			sent: { d2: { 'old:key': 1 } }
		});
		await run(cron);
		const after = await stored();
		expect(Object.keys(after.devices)).toEqual(['d1']);
		expect(Object.keys(after.sent)).toEqual(['d1']);
		expect(after.cron.error).toBeNull();
	});

	test('never calls an address that is not https, and drops that phone', async () => {
		await seed({
			items: [feed],
			basis: 5,
			devices: {
				d1: device('https://push.example.com/ok/1'),
				d3: device('http://push.example.com/ok/3')
			}
		});
		await run(cron);
		expect(pushed).toEqual({ 'https://push.example.com/ok/1': 1 });
		expect(Object.keys((await stored()).devices)).toEqual(['d1']);
	});

	test('records a push service that refuses, and tries again on the next run', async () => {
		await seed({
			items: [feed],
			basis: 5,
			devices: { d4: device('https://push.example.com/broken/4') }
		});
		await run(cron);
		const after = await stored();
		expect(after.cron.error).toBe('push 500');
		expect(after.sent?.d4?.['feed:1']).toBeUndefined();
		expect(after.devices.d4).toBeDefined();

		await run(cron);
		expect(pushed['https://push.example.com/broken/4']).toBe(2);
	});

	test('with nothing planned, writes only its sign of life', async () => {
		await seed({ items: [], basis: 5, devices: { d1: device('https://push.example.com/ok/1') } });
		await run(cron);
		expect(pushed).toEqual({});
		const after = await stored();
		expect(after.cron.at).toBeTypeOf('number');
		expect(after.devices.d1).toBeDefined();
	});
});
