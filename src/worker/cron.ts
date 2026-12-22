// The cron's one run: read every family's planned reminders, send the ones that
// are due, and write back what was sent. Called by the Worker every minute
// (index.ts); kept apart so it can be run against the Firestore emulator.
import { due, heartbeat, type PushDoc } from './due';
import { decodeFields, firestore, type Doc, type ServiceAccount } from './firestore';
import { isPushEndpoint, sendPush } from './webpush';

export interface CronEnv {
	/** Secret: the Firebase service account key file (JSON). */
	FIREBASE_SERVICE_ACCOUNT: string;
	/** Secret: VAPID private key as a JWK (JSON). */
	VAPID_PRIVATE_KEY: string;
	VAPID_SUBJECT: string;
	/** Only for running on this computer: the Firestore emulator's host and port. */
	FIRESTORE_EMULATOR_HOST?: string;
}

export async function run(env: CronEnv) {
	if (!env.FIREBASE_SERVICE_ACCOUNT || !env.VAPID_PRIVATE_KEY) {
		console.warn('push: secrets not set, see docs/self-hosting.md');
		return;
	}
	const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) as ServiceAccount;
	const vapid = {
		jwk: JSON.parse(env.VAPID_PRIVATE_KEY) as JsonWebKey,
		subject: env.VAPID_SUBJECT
	};
	const db = firestore(sa, env.FIRESTORE_EMULATOR_HOST);
	const now = Date.now();

	for (const d of await db.list('push')) {
		// One family's trouble must not stop the others' reminders.
		try {
			await serve(d);
		} catch (e) {
			console.error('push', d.name, e);
		}
	}

	async function serve(d: Doc) {
		const doc = decodeFields(d.fields) as PushDoc;
		const { sends, sent } = due(doc, now);
		const gone = new Set<string>();
		// undefined: nothing was sent, so nothing is known about sending.
		let error: string | null | undefined = sends.length ? null : undefined;
		for (const s of sends) {
			// Not a push service's address: dropped like a subscription that ended.
			if (!isPushEndpoint(s.sub.endpoint)) {
				gone.add(s.device);
				continue;
			}
			try {
				const res = await sendPush(s.sub, s.message, vapid);
				if (res.ok) sent[s.device][s.key] = now;
				else if (res.status === 404 || res.status === 410) gone.add(s.device);
				else {
					error = `push ${res.status}`;
					console.error('push', res.status, await res.text());
				}
			} catch (e) {
				// Not marked as sent, so the next run tries again.
				error = `push ${(e as Error).message}`;
				console.error('push', e);
			}
		}
		const beat = heartbeat(doc.cron, now, error);

		// Only the changed fields, so a phone's own write in the meantime isn't lost.
		// A path that is named but given no value is deleted.
		const paths: string[] = [];
		const changedSent: Record<string, unknown> = {};
		for (const [id, map] of Object.entries(sent)) {
			if (gone.has(id)) continue;
			if (JSON.stringify(map) === JSON.stringify(doc.sent?.[id] ?? {})) continue;
			paths.push(`sent.${id}`);
			changedSent[id] = map;
		}
		for (const id of gone) {
			// The browser dropped the subscription: the phone leaves the list (a
			// family has room for 16) and puts itself back on its next start.
			paths.push(`devices.${id}`, `sent.${id}`);
		}
		if (beat) paths.push('cron');
		if (!paths.length) return;
		await db.patch(d.name, paths, {
			...(Object.keys(changedSent).length && { sent: changedSent }),
			...(beat && { cron: beat })
		});
	}
}
