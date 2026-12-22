// Firestore data layer for a shared family workspace.
//
// Read cost matters on the free tier: a plain listener on all events would
// re-read every document each time the app opens. Instead we load everything
// from the local cache for free, then listen only for documents whose
// server-set `syncedAt` is newer than what we have already received from the
// server. Deletes are soft (deleted: true), so they arrive through the same
// listener.
import {
	Timestamp,
	arrayRemove,
	arrayUnion,
	collection,
	deleteDoc,
	deleteField,
	doc,
	getDoc,
	getDocs,
	getDocsFromCache,
	getDocsFromServer,
	onSnapshot,
	query,
	serverTimestamp,
	setDoc,
	updateDoc,
	where,
	writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import type { Heartbeat } from '../worker/due';
import type { Lang } from './i18n';
import type { ProfilePatch } from './merge';
import type { Leads, Reminder } from './reminders';
import type { Report } from './report';
import type { BabyEvent, BabyProfile, Member, Role } from './types';

export interface Workspace {
	name: string;
	createdBy: string;
	memberIds: string[];
	members: Record<string, { name: string; initial: string; role?: Role }>;
	baby: BabyProfile;
	lastInvite?: string;
}

const eventsCol = (wid: string) => collection(db, 'workspaces', wid, 'events');
const wsDoc = (wid: string) => doc(db, 'workspaces', wid);

function toEvent(data: Record<string, unknown>): { event: BabyEvent; syncedAt: number } {
	const { syncedAt, ...rest } = data;
	return {
		event: rest as unknown as BabyEvent,
		syncedAt: (syncedAt as Timestamp | null)?.toMillis() ?? 0
	};
}

// Newest `syncedAt` seen in a snapshot that came from the server. It's not
// taken from the cache, because the cache also holds this phone's own writes:
// a write queued offline gets the server time when it's sent, which can be
// newer than the partner's entries that haven't arrived yet.
const watermarkKey = (wid: string) => `drimo-synced-${wid}`;

function readWatermark(wid: string): number {
	const saved = Number(localStorage.getItem(watermarkKey(wid))) || 0;
	// A mark from the future can't be right: read everything again.
	return saved > Date.now() + 5 * 60_000 ? 0 : saved;
}

function saveWatermark(wid: string, ms: number) {
	// Never past now (give or take the clocks): a time from the future would
	// make this phone skip everything that is synced before it.
	const mark = Math.min(ms, Date.now() + 5 * 60_000);
	if (mark > readWatermark(wid)) localStorage.setItem(watermarkKey(wid), String(mark));
}

export function connect(
	wid: string,
	on: {
		events: (events: BabyEvent[]) => void;
		workspace: (ws: Workspace) => void;
		error: (e: Error) => void;
	}
): () => void {
	let stopEvents = () => {};
	let stopped = false;

	const listen = (since: number) => {
		if (stopped) return;
		// One minute of overlap guards against clock rounding; upserts are idempotent.
		const q = query(
			eventsCol(wid),
			where('syncedAt', '>', Timestamp.fromMillis(Math.max(0, since - 60_000)))
		);
		// Metadata changes too, so we see the moment the result is confirmed by
		// the server even when nothing in it changed.
		stopEvents = onSnapshot(
			q,
			{ includeMetadataChanges: true },
			(snap) => {
				on.events(snap.docChanges().map((c) => toEvent(c.doc.data()).event));
				// Not from cache: the server has sent everything up to now that
				// matches the query, so all of it is safe to skip next time.
				if (snap.metadata.fromCache) return;
				saveWatermark(
					wid,
					snap.docs.reduce(
						(m, d) => (d.metadata.hasPendingWrites ? m : Math.max(m, toEvent(d.data()).syncedAt)),
						0
					)
				);
			},
			on.error
		);
	};

	getDocsFromCache(eventsCol(wid))
		.then((snap) => {
			const rows = snap.docs.map((d) => toEvent(d.data()));
			on.events(rows.map((r) => r.event));
			// Never past what the cache holds: if the browser cleared it, read everything again.
			const cached = rows.reduce((m, r) => Math.max(m, r.syncedAt), 0);
			listen(Math.min(readWatermark(wid), cached));
		})
		.catch(() => listen(0));

	const stopWs = onSnapshot(
		wsDoc(wid),
		(snap) => {
			if (snap.exists()) on.workspace(snap.data() as Workspace);
		},
		on.error
	);

	return () => {
		stopped = true;
		stopEvents();
		stopWs();
	};
}

/** Fire-and-forget: the write is applied to the local cache at once and queued while offline. */
export function putEvent(wid: string, e: BabyEvent): Promise<void> {
	return setDoc(doc(eventsCol(wid), e.id), { ...$snapshot(e), syncedAt: serverTimestamp() });
}

/**
 * Every entry as the server has it, deleted ones included. One read per entry:
 * for a restore, not for everyday use.
 */
export async function fetchEvents(wid: string): Promise<BabyEvent[]> {
	const snap = await getDocsFromServer(eventsCol(wid));
	return snap.docs.map((d) => toEvent(d.data()).event);
}

/**
 * Write many entries, a few hundred per request (a restore). Waits for the
 * server, so it needs a connection; `progress` hears how many are done.
 */
export async function putEvents(
	wid: string,
	events: BabyEvent[],
	progress?: (done: number) => void
): Promise<void> {
	const SIZE = 300;
	for (let i = 0; i < events.length; i += SIZE) {
		const batch = writeBatch(db);
		for (const e of events.slice(i, i + SIZE))
			batch.set(doc(eventsCol(wid), e.id), { ...$snapshot(e), syncedAt: serverTimestamp() });
		await batch.commit();
		progress?.(Math.min(i + SIZE, events.length));
	}
}

/**
 * Write only some fields (plus `updatedAt`), so the other phone's concurrent
 * change to a different field survives, e.g. its side switch during "Done".
 */
export function patchEvent(wid: string, e: BabyEvent, fields: (keyof BabyEvent)[]): Promise<void> {
	const patch = Object.fromEntries(fields.map((f) => [f, e[f] ?? null]));
	return updateDoc(doc(eventsCol(wid), e.id), {
		...$snapshot(patch),
		updatedAt: e.updatedAt,
		syncedAt: serverTimestamp()
	});
}

/**
 * Write only the profile keys that changed, as `baby.<key>` field paths, so a
 * phone that was offline doesn't put back the other parent's older settings.
 */
export function putProfile(wid: string, patch: ProfilePatch): Promise<void> {
	const update: Record<string, unknown> = {};
	for (const [k, v] of Object.entries($snapshot(patch.set))) update[`baby.${k}`] = v;
	for (const k of patch.remove) update[`baby.${k}`] = deleteField();
	return updateDoc(wsDoc(wid), update);
}

// push/{wid}: reminders for the push cron (src/worker), and each phone's
// subscription and lead times. Top level, so the cron reads it in one query.
const pushDoc = (wid: string) => doc(db, 'push', wid);

/**
 * Replace the planned reminders. `basis` is the newest event `updatedAt` they
 * were planned from; the rules reject an older basis, so a phone that hasn't
 * synced yet can't overwrite a fresher plan.
 */
export function putReminders(wid: string, items: Reminder[], basis: number): Promise<void> {
	return setDoc(pushDoc(wid), { items, basis }, { merge: true });
}

export interface PushDevice {
	uid: string;
	sub: { endpoint: string; p256dh: string; auth: string } | null;
	leads: Leads;
	/** The phone's language, so the cron sends its reminders in it. */
	lang?: Lang;
	test?: number;
}

export function putDevice(wid: string, id: string, d: Partial<PushDevice>): Promise<void> {
	return setDoc(pushDoc(wid), { devices: { [id]: d } }, { merge: true });
}

/** Take a phone off the reminders (switched off there, or its permission is gone). */
export function dropDevice(wid: string, id: string): Promise<void> {
	return updateDoc(pushDoc(wid), { [`devices.${id}`]: deleteField() });
}

/**
 * The push cron's heartbeat. `fromServer` is false while offline, when the
 * cached value says nothing about whether the cron still runs.
 */
export function watchHeartbeat(
	wid: string,
	on: (beat: Heartbeat | null, fromServer: boolean) => void
): () => void {
	return onSnapshot(
		pushDoc(wid),
		{ includeMetadataChanges: true },
		(snap) => on((snap.get('cron') as Heartbeat | undefined) ?? null, !snap.metadata.fromCache),
		(e) => console.warn('heartbeat', e)
	);
}

// install/main: written once, by whoever starts this installation's family.
const installDoc = () => doc(db, 'install', 'main');

/** Whether this installation already has its family: then people join by invitation only. */
export async function familyStarted(): Promise<boolean> {
	return (await getDoc(installDoc())).exists();
}

export async function userWorkspace(uid: string): Promise<string | null> {
	const snap = await getDoc(doc(db, 'users', uid));
	return (snap.data()?.workspaceId as string | undefined) ?? null;
}

export async function createWorkspace(
	me: Member & { email: string },
	baby: BabyProfile
): Promise<string> {
	const ref = doc(collection(db, 'workspaces'));
	const batch = writeBatch(db);
	batch.set(ref, {
		name: baby.name,
		createdBy: me.id,
		memberIds: [me.id],
		members: { [me.id]: { name: me.name, initial: me.initial, role: 'parent' } },
		baby
	} satisfies Workspace);
	batch.set(doc(db, 'users', me.id), { workspaceId: ref.id, name: me.name, email: me.email });
	// Claims this installation: the rules allow one family, started once.
	batch.set(installDoc(), { owner: me.id, workspace: ref.id });
	await batch.commit();
	return ref.id;
}

export async function createInvite(wid: string, uid: string, role: Role): Promise<string> {
	const code = Array.from(crypto.getRandomValues(new Uint8Array(15)), (b) =>
		b.toString(36).padStart(2, '0')
	).join('');
	await setDoc(doc(db, 'workspaces', wid, 'invites', code), {
		createdBy: uid,
		role,
		expiresAt: Timestamp.fromMillis(Date.now() + 7 * 24 * 3600_000)
	});
	return code;
}

/**
 * One write: the member is added, the invitation is used up and the account
 * points at the family. The rules refuse the join unless the invitation is
 * deleted with it, so a link admits one person.
 */
export async function joinWorkspace(
	wid: string,
	code: string,
	me: Member & { email: string },
	/** From the link; the rules check it against the invitation itself. */
	role: Role
): Promise<void> {
	const batch = writeBatch(db);
	batch.update(wsDoc(wid), {
		memberIds: arrayUnion(me.id),
		[`members.${me.id}`]: { name: me.name, initial: me.initial, role },
		lastInvite: code
	});
	batch.delete(doc(db, 'workspaces', wid, 'invites', code));
	batch.set(doc(db, 'users', me.id), { workspaceId: wid, name: me.name, email: me.email });
	await batch.commit();
}

/** The signed-in person no longer belongs to a workspace (removed by a parent). */
export function forgetWorkspace(uid: string): Promise<void> {
	return setDoc(doc(db, 'users', uid), { workspaceId: null }, { merge: true });
}

/**
 * A parent takes someone out of the family; their entries stay. Their phones
 * are taken off the reminders too, or they would keep hearing when the baby
 * was fed.
 */
export async function removeMember(wid: string, uid: string): Promise<void> {
	await updateDoc(wsDoc(wid), {
		memberIds: arrayRemove(uid),
		[`members.${uid}`]: deleteField()
	});
	try {
		const devices = ((await getDoc(pushDoc(wid))).get('devices') ?? {}) as Record<
			string,
			{ uid?: string }
		>;
		const theirs = Object.keys(devices).filter((id) => devices[id]?.uid === uid);
		if (theirs.length === 0) return;
		await updateDoc(
			pushDoc(wid),
			Object.fromEntries(theirs.map((id) => [`devices.${id}`, deleteField()]))
		);
	} catch (e) {
		// The member is out either way; only their reminders go on until the
		// subscription ends. Removing them again is not needed: nothing else is left.
		console.warn('remove devices', e);
	}
}

export function setMemberRole(wid: string, uid: string, role: Role): Promise<void> {
	return updateDoc(wsDoc(wid), { [`members.${uid}.role`]: role });
}

// shares/{token}: a read-only snapshot of the report for a doctor or family,
// opened without an account by whoever has the link. Not live access: the
// numbers are copied in when the link is made. The token is the secret.
export interface Share {
	wid: string;
	createdBy: string;
	createdAt: number;
	expiresAt: Timestamp;
	topics: string[];
	baby: Pick<BabyProfile, 'name' | 'birthDate' | 'nightStartHour' | 'nightEndHour'>;
	report: Report;
}

export function newToken(): string {
	return Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
		b.toString(36).padStart(2, '0')
	).join('');
}

export async function createShare(share: Omit<Share, 'expiresAt'>, days: number): Promise<string> {
	const token = newToken();
	await setDoc(doc(db, 'shares', token), {
		...$snapshot(share),
		expiresAt: Timestamp.fromMillis(Date.now() + days * 24 * 3600_000)
	});
	return token;
}

export async function listShares(wid: string): Promise<(Share & { token: string })[]> {
	const snap = await getDocs(query(collection(db, 'shares'), where('wid', '==', wid)));
	return snap.docs.map((d) => ({ ...(d.data() as Share), token: d.id }));
}

export function revokeShare(token: string): Promise<void> {
	return deleteDoc(doc(db, 'shares', token));
}

/**
 * Null when the link was revoked, has expired (the rules refuse it) or never
 * existed. Any other failure (offline, a bad connection) is thrown, so the
 * page can offer to try again instead of calling a good link expired.
 */
export async function getShare(token: string): Promise<Share | null> {
	try {
		const snap = await getDoc(doc(db, 'shares', token));
		return snap.exists() ? (snap.data() as Share) : null;
	} catch (e) {
		if ((e as { code?: string }).code === 'permission-denied') return null;
		throw e;
	}
}

/** Strip Svelte proxies before handing objects to Firestore. */
function $snapshot<T>(v: T): T {
	return JSON.parse(JSON.stringify(v)) as T;
}
