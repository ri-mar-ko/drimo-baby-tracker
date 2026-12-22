// firestore.rules against the Firestore emulator: one family per installation,
// started by whoever comes first; what each role may do; invitations that work
// once; and report links.
// Run with `pnpm test:rules`.
import { readFileSync } from 'node:fs';
import {
	assertFails,
	assertSucceeds,
	initializeTestEnvironment,
	type RulesTestEnvironment
} from '@firebase/rules-unit-testing';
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
	query,
	serverTimestamp,
	setDoc,
	updateDoc,
	where,
	writeBatch,
	type Firestore
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest';

const RULES = readFileSync('firestore.rules', 'utf8');
const PROJECT = 'demo-drimo';
const DAY = 24 * 3600_000;
const W = 'fam';

// The person who starts the family, the people they invite, and someone else.
const OWNER = { uid: 'owner', email: 'you@example.com' };
const PARTNER = { uid: 'partner', email: 'partner@example.com' };
const CARER = { uid: 'carer', email: 'carer@example.com' };
const VIEWER = { uid: 'viewer', email: 'viewer@example.com' };
const STRANGER = { uid: 'stranger', email: 'stranger@example.com' };

let env: RulesTestEnvironment;

const load = async (rules: string) =>
	(env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { rules } }));

const as = (who: { uid: string; email: string }, verified = true): Firestore =>
	env
		.authenticatedContext(who.uid, { email: who.email, email_verified: verified })
		.firestore() as unknown as Firestore;
const anyone = (): Firestore => env.unauthenticatedContext().firestore() as unknown as Firestore;

/** Writes past the rules, to set a scene. */
const seed = (write: (db: Firestore) => Promise<unknown>) =>
	env.withSecurityRulesDisabled((ctx) => write(ctx.firestore() as unknown as Firestore));

const member = (name: string, role: string) => ({ name, initial: name[0], role });
const baby = { name: 'Emma', birthDate: '2026-11-01', maxFeedGapMin: 150 };

/** A family of four: the owner and the partner as parents, a caregiver and a viewer. */
const family = () =>
	seed((db) =>
		setDoc(doc(db, 'workspaces', W), {
			name: 'Emma',
			createdBy: OWNER.uid,
			memberIds: [OWNER.uid, PARTNER.uid, CARER.uid, VIEWER.uid],
			members: {
				[OWNER.uid]: member('Dad', 'parent'),
				[PARTNER.uid]: member('Mom', 'parent'),
				[CARER.uid]: member('Nana', 'carer'),
				[VIEWER.uid]: member('Grandpa', 'viewer')
			},
			baby
		}).then(() => setDoc(doc(db, 'install', 'main'), { owner: OWNER.uid, workspace: W }))
	);

/** A family with the owner alone, and an invitation waiting. */
const familyOfOne = (role = 'parent', expiresIn = 7 * DAY, code = 'code1') =>
	seed(async (db) => {
		await setDoc(doc(db, 'workspaces', W), {
			name: 'Emma',
			createdBy: OWNER.uid,
			memberIds: [OWNER.uid],
			members: { [OWNER.uid]: member('Dad', 'parent') },
			baby
		});
		await setDoc(doc(db, 'install', 'main'), { owner: OWNER.uid, workspace: W });
		await setDoc(doc(db, 'workspaces', W, 'invites', code), {
			createdBy: OWNER.uid,
			role,
			expiresAt: Timestamp.fromMillis(Date.now() + expiresIn)
		});
	});

/** The join as the app writes it (cloud.ts, joinWorkspace). */
function join(
	who: { uid: string; email: string },
	{ code = 'code1', role = 'parent', useUp = true, extra = {} as Record<string, unknown> } = {}
) {
	const db = as(who);
	const batch = writeBatch(db);
	batch.update(doc(db, 'workspaces', W), {
		memberIds: arrayUnion(who.uid),
		[`members.${who.uid}`]: member('New', role),
		lastInvite: code,
		...extra
	});
	if (useUp) batch.delete(doc(db, 'workspaces', W, 'invites', code));
	batch.set(doc(db, 'users', who.uid), { workspaceId: W, name: 'New', email: who.email });
	return batch.commit();
}

const event = (id: string, createdBy: string) => ({
	id,
	type: 'diaper',
	start: 1,
	end: 1,
	data: { wet: true, dirty: false },
	createdBy,
	createdAt: 1,
	updatedAt: 1,
	// As the app writes it: the server's time.
	syncedAt: serverTimestamp()
});

const share = (createdBy: string, days: number, wid = W) => ({
	wid,
	createdBy,
	createdAt: Date.now(),
	expiresAt: Timestamp.fromMillis(Date.now() + days * DAY),
	topics: ['sleep'],
	baby: { name: 'Emma', birthDate: '2026-11-01' },
	report: { length: 7 }
});

beforeAll(() => load(RULES));
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

describe('starting the family', () => {
	const fresh = (uid: string, role = 'parent') => ({
		name: 'Emma',
		createdBy: uid,
		memberIds: [uid],
		members: { [uid]: member('Dad', role) },
		baby
	});

	/** The start as the app writes it (cloud.ts, createWorkspace). */
	function start(
		who: { uid: string; email: string },
		{
			wid = 'new',
			family = fresh(who.uid) as Record<string, unknown>,
			install = { owner: who.uid, workspace: wid } as Record<string, unknown> | null,
			verified = true
		} = {}
	) {
		const db = as(who, verified);
		const batch = writeBatch(db);
		batch.set(doc(db, 'workspaces', wid), family);
		batch.set(doc(db, 'users', who.uid), { workspaceId: wid, name: 'Dad', email: who.email });
		if (install) batch.set(doc(db, 'install', 'main'), install);
		return batch.commit();
	}

	test('whoever comes first starts it, as its first parent', async () => {
		await assertSucceeds(start(OWNER));
		await assertSucceeds(getDoc(doc(as(OWNER), 'workspaces', 'new')));
	});

	test('nobody starts a second one', async () => {
		await start(OWNER);
		await assertFails(start(STRANGER, { wid: 'other' }));
		await assertFails(start(OWNER, { wid: 'again' }));
		// Nor by leaving the claim out, or by pointing it at the new family.
		await assertFails(start(STRANGER, { wid: 'other', install: null }));
		await assertFails(setDoc(doc(as(STRANGER), 'workspaces', 'other'), fresh(STRANGER.uid)));
	});

	test('the family and its claim are written together or not at all', async () => {
		await assertFails(start(OWNER, { install: null }));
		await assertFails(setDoc(doc(as(OWNER), 'workspaces', 'new'), fresh(OWNER.uid)));
		await assertFails(
			setDoc(doc(as(OWNER), 'install', 'main'), { owner: OWNER.uid, workspace: 'nowhere' })
		);
		await assertFails(start(OWNER, { install: { owner: OWNER.uid, workspace: 'elsewhere' } }));
		await assertFails(start(OWNER, { install: { owner: PARTNER.uid, workspace: 'new' } }));
		await assertFails(start(OWNER, { install: { owner: OWNER.uid, workspace: 'new', note: 'x' } }));
	});

	test('a claim cannot be taken for someone else’s family, changed or removed', async () => {
		await familyOfOne();
		await seed((db) => deleteDoc(doc(db, 'install', 'main')));
		// The family exists without its claim: a stranger cannot claim it.
		await assertFails(
			setDoc(doc(as(STRANGER), 'install', 'main'), { owner: STRANGER.uid, workspace: W })
		);
		await seed((db) => setDoc(doc(db, 'install', 'main'), { owner: OWNER.uid, workspace: W }));
		await assertFails(updateDoc(doc(as(OWNER), 'install', 'main'), { workspace: 'other' }));
		await assertFails(deleteDoc(doc(as(OWNER), 'install', 'main')));
	});

	test('anyone signed in can see that the family exists; nobody signed out', async () => {
		await familyOfOne();
		await assertSucceeds(getDoc(doc(as(STRANGER), 'install', 'main')));
		await assertFails(getDoc(doc(anyone(), 'install', 'main')));
		await assertFails(getDocs(collection(as(STRANGER), 'install')));
	});

	test('an unverified address is not enough, and nobody signed out', async () => {
		await assertFails(start(OWNER, { verified: false }));
		await assertFails(setDoc(doc(anyone(), 'workspaces', 'new'), fresh('nobody')));
	});

	test('not with a second member, and not as anything but a parent', async () => {
		await assertFails(
			start(OWNER, { family: { ...fresh(OWNER.uid), memberIds: [OWNER.uid, STRANGER.uid] } })
		);
		await assertFails(start(OWNER, { family: fresh(OWNER.uid, 'viewer') }));
		await assertFails(start(OWNER, { family: { ...fresh(OWNER.uid), createdBy: PARTNER.uid } }));
	});
});

describe('joining with an invitation', () => {
	test('whoever holds the link joins, and the invitation is used up', async () => {
		await familyOfOne();
		await assertSucceeds(join(PARTNER));
		await assertSucceeds(getDoc(doc(as(PARTNER), 'workspaces', W)));
		// The same link a second time, by someone else.
		await assertFails(join(STRANGER));
	});

	test('nobody joins without an invitation', async () => {
		await familyOfOne();
		await seed((db) => deleteDoc(doc(db, 'workspaces', W, 'invites', 'code1')));
		await assertFails(join(STRANGER));
		await assertFails(join(STRANGER, { useUp: false }));
		await assertFails(
			updateDoc(doc(as(STRANGER), 'workspaces', W), {
				memberIds: arrayUnion(STRANGER.uid),
				[`members.${STRANGER.uid}`]: member('X', 'parent')
			})
		);
	});

	test('not without using the invitation up', async () => {
		await familyOfOne();
		await assertFails(join(PARTNER, { useUp: false }));
	});

	test('an expired invitation is refused', async () => {
		await familyOfOne('parent', -1000);
		await assertFails(join(PARTNER));
	});

	test('a code that does not exist is refused', async () => {
		await familyOfOne();
		await assertFails(join(PARTNER, { code: 'guess' }));
	});

	test('only in the role the invitation was made for', async () => {
		await familyOfOne('viewer');
		await assertFails(join(PARTNER, { role: 'parent' }));
		await assertFails(join(PARTNER, { role: 'carer' }));
		await assertSucceeds(join(PARTNER, { role: 'viewer' }));
	});

	test('joining changes nothing else', async () => {
		await familyOfOne();
		await assertFails(join(PARTNER, { extra: { 'baby.name': 'Other' } }));
		await assertFails(join(PARTNER, { extra: { createdBy: PARTNER.uid } }));
		await assertFails(
			join(PARTNER, { extra: { [`members.${OWNER.uid}`]: member('Dad', 'viewer') } })
		);
		await assertFails(join(PARTNER, { extra: { memberIds: arrayUnion(PARTNER.uid, 'friend') } }));
	});

	test('an invitation cannot be deleted by someone who is not joining', async () => {
		await familyOfOne();
		await assertFails(deleteDoc(doc(as(PARTNER), 'workspaces', W, 'invites', 'code1')));
		await assertFails(getDoc(doc(as(PARTNER), 'workspaces', W, 'invites', 'code1')));
	});

	test('joining with one invitation cannot use up another', async () => {
		await familyOfOne();
		await seed((db) =>
			setDoc(doc(db, 'workspaces', W, 'invites', 'code2'), {
				createdBy: OWNER.uid,
				role: 'parent',
				expiresAt: Timestamp.fromMillis(Date.now() + DAY)
			})
		);
		const db = as(PARTNER);
		const batch = writeBatch(db);
		batch.update(doc(db, 'workspaces', W), {
			memberIds: arrayUnion(PARTNER.uid),
			[`members.${PARTNER.uid}`]: member('New', 'parent'),
			lastInvite: 'code1'
		});
		batch.delete(doc(db, 'workspaces', W, 'invites', 'code1'));
		batch.delete(doc(db, 'workspaces', W, 'invites', 'code2'));
		await assertFails(batch.commit());
	});

	test('a removed member cannot come back without a new invitation', async () => {
		await familyOfOne();
		await join(PARTNER);
		await updateDoc(doc(as(OWNER), 'workspaces', W), {
			memberIds: arrayRemove(PARTNER.uid),
			[`members.${PARTNER.uid}`]: deleteField()
		});
		await assertFails(join(PARTNER));
		await assertFails(join(PARTNER, { useUp: false }));
	});

	test('a ninth member is refused', async () => {
		const ids = ['owner', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
		await seed(async (db) => {
			await setDoc(doc(db, 'workspaces', W), {
				name: 'Emma',
				createdBy: OWNER.uid,
				memberIds: ids,
				members: Object.fromEntries(ids.map((id) => [id, member(id, 'parent')])),
				baby
			});
			await setDoc(doc(db, 'workspaces', W, 'invites', 'code1'), {
				createdBy: OWNER.uid,
				role: 'viewer',
				expiresAt: Timestamp.fromMillis(Date.now() + DAY)
			});
		});
		await assertFails(join(PARTNER, { role: 'viewer' }));
	});
});

describe('the family document', () => {
	beforeEach(family);
	const ws = (who: { uid: string; email: string }) => doc(as(who), 'workspaces', W);

	test('members read it, others do not', async () => {
		await assertSucceeds(getDoc(ws(VIEWER)));
		await assertFails(getDoc(ws(STRANGER)));
		await assertFails(getDoc(doc(anyone(), 'workspaces', W)));
	});

	test('a parent changes the profile; a caregiver and a viewer do not', async () => {
		await assertSucceeds(updateDoc(ws(PARTNER), { 'baby.maxFeedGapMin': 180 }));
		await assertFails(updateDoc(ws(CARER), { 'baby.maxFeedGapMin': 180 }));
		await assertFails(updateDoc(ws(VIEWER), { 'baby.maxFeedGapMin': 180 }));
	});

	test('a parent changes a role; nobody else changes one, their own included', async () => {
		await assertSucceeds(updateDoc(ws(OWNER), { [`members.${CARER.uid}.role`]: 'viewer' }));
		await assertFails(updateDoc(ws(CARER), { [`members.${CARER.uid}.role`]: 'parent' }));
		await assertFails(updateDoc(ws(VIEWER), { [`members.${VIEWER.uid}.role`]: 'carer' }));
	});

	test('a parent removes a member, who then reads nothing', async () => {
		await assertSucceeds(
			updateDoc(ws(PARTNER), {
				memberIds: arrayRemove(CARER.uid),
				[`members.${CARER.uid}`]: deleteField()
			})
		);
		await assertFails(getDoc(ws(CARER)));
		await assertFails(getDocs(collection(as(CARER), 'workspaces', W, 'events')));
	});

	test('the member list and the role map stay in step', async () => {
		await assertFails(updateDoc(ws(OWNER), { memberIds: arrayRemove(CARER.uid) }));
		await assertFails(updateDoc(ws(OWNER), { [`members.${CARER.uid}`]: deleteField() }));
	});

	test('a parent cannot add anyone: people come by invitation', async () => {
		await assertFails(
			updateDoc(ws(OWNER), {
				memberIds: arrayUnion(STRANGER.uid),
				[`members.${STRANGER.uid}`]: member('X', 'viewer')
			})
		);
	});

	test('the person who started the family cannot be removed', async () => {
		await assertFails(
			updateDoc(ws(PARTNER), {
				memberIds: arrayRemove(OWNER.uid),
				[`members.${OWNER.uid}`]: deleteField()
			})
		);
		await assertFails(updateDoc(ws(PARTNER), { createdBy: PARTNER.uid }));
	});

	test('the person who started the family stays a parent', async () => {
		await assertFails(updateDoc(ws(PARTNER), { [`members.${OWNER.uid}.role`]: 'viewer' }));
		await assertFails(updateDoc(ws(PARTNER), { [`members.${OWNER.uid}.role`]: 'carer' }));
		await assertSucceeds(updateDoc(ws(PARTNER), { [`members.${OWNER.uid}.name`]: 'Daddy' }));
	});

	test('a family whose starter is not a parent (older data) still works, and can put that right', async () => {
		await seed((db) =>
			updateDoc(doc(db, 'workspaces', W), { [`members.${OWNER.uid}.role`]: 'viewer' })
		);
		await assertSucceeds(updateDoc(ws(PARTNER), { 'baby.maxFeedGapMin': 180 }));
		await assertSucceeds(updateDoc(ws(PARTNER), { [`members.${OWNER.uid}.role`]: 'parent' }));
		await assertFails(updateDoc(ws(PARTNER), { [`members.${OWNER.uid}.role`]: 'viewer' }));
	});

	test('a parent cannot remove or demote themselves', async () => {
		await assertFails(
			updateDoc(ws(PARTNER), {
				memberIds: arrayRemove(PARTNER.uid),
				[`members.${PARTNER.uid}`]: deleteField()
			})
		);
		await assertFails(updateDoc(ws(PARTNER), { [`members.${PARTNER.uid}.role`]: 'viewer' }));
	});

	test('nobody deletes a family', async () => {
		await assertFails(deleteDoc(ws(OWNER)));
	});
});

describe('invitations', () => {
	beforeEach(family);
	const invite = (role: string, days = 7, createdBy = OWNER.uid) => ({
		createdBy,
		role,
		expiresAt: Timestamp.fromMillis(Date.now() + days * DAY)
	});
	const at = (who: { uid: string; email: string }, code = 'new') =>
		doc(as(who), 'workspaces', W, 'invites', code);

	test('a parent makes, reads and takes back an invitation', async () => {
		await assertSucceeds(setDoc(at(OWNER), invite('carer')));
		await assertSucceeds(getDoc(at(PARTNER)));
		await assertSucceeds(deleteDoc(at(PARTNER)));
	});

	test('a caregiver and a viewer do none of it', async () => {
		await seed((db) => setDoc(doc(db, 'workspaces', W, 'invites', 'new'), invite('carer')));
		await assertFails(setDoc(at(CARER, 'mine'), invite('parent', 7, CARER.uid)));
		await assertFails(getDoc(at(CARER)));
		await assertFails(getDocs(collection(as(VIEWER), 'workspaces', W, 'invites')));
		await assertFails(deleteDoc(at(VIEWER)));
	});

	test('only for a known role, in the maker’s name, for about a week', async () => {
		await assertFails(setDoc(at(OWNER), invite('admin')));
		await assertFails(setDoc(at(OWNER), invite('carer', 7, PARTNER.uid)));
		await assertFails(setDoc(at(OWNER), invite('carer', 30)));
	});

	test('an invitation is never changed', async () => {
		await seed((db) => setDoc(doc(db, 'workspaces', W, 'invites', 'new'), invite('viewer')));
		await assertFails(updateDoc(at(OWNER), { role: 'parent' }));
	});
});

describe('entries', () => {
	beforeEach(family);
	const at = (who: { uid: string; email: string }, id: string) =>
		doc(as(who), 'workspaces', W, 'events', id);

	test('parents and caregivers log; a viewer reads', async () => {
		await assertSucceeds(setDoc(at(OWNER, 'a'), event('a', OWNER.uid)));
		await assertSucceeds(setDoc(at(CARER, 'b'), event('b', CARER.uid)));
		await assertFails(setDoc(at(VIEWER, 'c'), event('c', VIEWER.uid)));
		await assertSucceeds(getDoc(at(VIEWER, 'a')));
	});

	test('anyone who logs may edit any entry, but not who logged it', async () => {
		await seed((db) => setDoc(doc(db, 'workspaces', W, 'events', 'a'), event('a', OWNER.uid)));
		const synced = { syncedAt: serverTimestamp() };
		await assertSucceeds(
			updateDoc(at(CARER, 'a'), { deleted: true, updatedBy: CARER.uid, ...synced })
		);
		await assertFails(updateDoc(at(CARER, 'a'), { createdBy: CARER.uid, ...synced }));
		await assertFails(updateDoc(at(VIEWER, 'a'), { deleted: true, ...synced }));
		await assertFails(updateDoc(at(OWNER, 'a'), { id: 'other', ...synced }));
	});

	test('an entry is saved under its own id and never deleted for good', async () => {
		await assertFails(setDoc(at(OWNER, 'a'), event('other', OWNER.uid)));
		await seed((db) => setDoc(doc(db, 'workspaces', W, 'events', 'a'), event('a', OWNER.uid)));
		await assertFails(deleteDoc(at(OWNER, 'a')));
	});

	test('the sync time is the server’s, never one the phone made up', async () => {
		const future = Timestamp.fromMillis(Date.now() + 365 * DAY);
		await assertFails(setDoc(at(CARER, 'a'), { ...event('a', CARER.uid), syncedAt: future }));
		await assertFails(setDoc(at(CARER, 'a'), { ...event('a', CARER.uid), syncedAt: null }));
		await seed((db) => setDoc(doc(db, 'workspaces', W, 'events', 'b'), event('b', OWNER.uid)));
		await assertFails(updateDoc(at(CARER, 'b'), { note: 'x', syncedAt: future }));
		await assertFails(updateDoc(at(CARER, 'b'), { note: 'x' }));
	});

	test('an entry has the shape of one', async () => {
		const bad = (patch: Record<string, unknown>) =>
			setDoc(at(OWNER, 'a'), { ...event('a', OWNER.uid), ...patch });
		await assertFails(bad({ data: null }));
		await assertFails(bad({ data: 'text' }));
		await assertFails(bad({ start: 'now' }));
		await assertFails(bad({ end: 'later' }));
		await assertFails(bad({ updatedAt: null }));
		await assertFails(bad({ type: 7 }));
		await assertSucceeds(bad({ end: null }));
	});

	test('a caregiver logs only as themselves', async () => {
		await assertFails(setDoc(at(CARER, 'a'), event('a', OWNER.uid)));
	});

	test('a parent may save an entry under another member (restoring a backup)', async () => {
		await assertSucceeds(setDoc(at(OWNER, 'a'), event('a', PARTNER.uid)));
		await assertFails(setDoc(at(OWNER, 'b'), event('b', STRANGER.uid)));
	});

	test('nobody outside the family reads or writes', async () => {
		await seed((db) => setDoc(doc(db, 'workspaces', W, 'events', 'a'), event('a', OWNER.uid)));
		await assertFails(getDoc(at(STRANGER, 'a')));
		await assertFails(getDocs(collection(as(STRANGER), 'workspaces', W, 'events')));
		await assertFails(setDoc(at(STRANGER, 'b'), event('b', STRANGER.uid)));
		await assertFails(getDoc(doc(anyone(), 'workspaces', W, 'events', 'a')));
	});
});

describe('push reminders', () => {
	beforeEach(family);
	const at = (who: { uid: string; email: string }) => doc(as(who), 'push', W);
	const now = Date.now();

	test('those who log write the plan; an older plan is refused', async () => {
		await assertSucceeds(setDoc(at(CARER), { items: [], basis: 10 }, { merge: true }));
		await assertSucceeds(setDoc(at(OWNER), { items: [], basis: 12 }, { merge: true }));
		await assertFails(setDoc(at(PARTNER), { items: [], basis: 11 }, { merge: true }));
	});

	test('a plan dated in the future is refused, so nobody can lock the plan', async () => {
		await assertSucceeds(setDoc(at(OWNER), { items: [], basis: now }, { merge: true }));
		await assertFails(setDoc(at(CARER), { basis: now + 30 * DAY }, { merge: true }));
		await assertFails(setDoc(at(CARER), { basis: 'soon' }, { merge: true }));
		await assertSucceeds(setDoc(at(PARTNER), { items: [], basis: now + 1000 }, { merge: true }));
	});

	test('a plan stored from the future does not lock the phones’ own settings', async () => {
		await seed((db) => setDoc(doc(db, 'push', W), { items: [], basis: now + 30 * DAY }));
		const device = { devices: { d1: { uid: OWNER.uid, sub: null, leads: {} } } };
		await assertSucceeds(setDoc(at(OWNER), device, { merge: true }));
		await assertSucceeds(updateDoc(at(OWNER), { 'devices.d1': deleteField() }));
		await assertFails(setDoc(at(OWNER), { items: [], basis: now + 31 * DAY }, { merge: true }));
	});

	test('what the cron writes is not the phones’ to write', async () => {
		await seed((db) => setDoc(doc(db, 'push', W), { items: [], basis: 1 }));
		await assertFails(setDoc(at(CARER), { sent: { d1: { k: 1 } } }, { merge: true }));
		await assertFails(setDoc(at(OWNER), { cron: { at: now * 2, error: null } }, { merge: true }));
		await assertFails(setDoc(at(OWNER), { other: 1 }, { merge: true }));
	});

	test('a viewer saves their own phone, not the plan', async () => {
		const device = { devices: { d1: { uid: VIEWER.uid, sub: null, leads: {} } } };
		await assertSucceeds(setDoc(at(VIEWER), device, { merge: true }));
		await assertSucceeds(setDoc(at(VIEWER), device, { merge: true }));
		await assertFails(setDoc(at(VIEWER), { items: [], basis: 99 }, { merge: true }));
		await assertSucceeds(getDoc(at(VIEWER)));
	});

	test('a family has room for 16 phones', async () => {
		const phones = (n: number) => ({
			devices: Object.fromEntries(
				Array.from({ length: n }, (_, i) => [`d${i}`, { uid: VIEWER.uid, sub: null, leads: {} }])
			)
		});
		await assertSucceeds(setDoc(at(VIEWER), phones(16), { merge: true }));
		await assertFails(setDoc(at(VIEWER), phones(17), { merge: true }));
		await assertFails(setDoc(at(OWNER), phones(17), { merge: true }));
	});

	test('a parent takes a removed member’s phone off the list', async () => {
		await seed((db) =>
			setDoc(doc(db, 'push', W), {
				items: [],
				basis: 5,
				devices: { d1: { uid: CARER.uid, sub: null }, d2: { uid: OWNER.uid, sub: null } }
			})
		);
		await assertSucceeds(updateDoc(at(OWNER), { 'devices.d1': deleteField() }));
	});

	test('nobody outside the family, and no deleting', async () => {
		await seed((db) => setDoc(doc(db, 'push', W), { items: [], basis: 1 }));
		await assertFails(getDoc(at(STRANGER)));
		await assertFails(setDoc(at(STRANGER), { devices: {} }, { merge: true }));
		await assertFails(deleteDoc(at(OWNER)));
	});
});

describe('report links', () => {
	beforeEach(family);

	test('a parent makes one for up to a month, for their own family', async () => {
		const db = as(OWNER);
		await assertSucceeds(setDoc(doc(db, 'shares', 't1'), share(OWNER.uid, 30)));
		await assertFails(setDoc(doc(db, 'shares', 't2'), share(OWNER.uid, 40)));
		await assertFails(setDoc(doc(db, 'shares', 't3'), share(PARTNER.uid, 7)));
		await assertFails(setDoc(doc(db, 'shares', 't4'), share(OWNER.uid, 7, 'another-family')));
	});

	test('a caregiver, a viewer and a stranger make none', async () => {
		await assertFails(setDoc(doc(as(CARER), 'shares', 't'), share(CARER.uid, 7)));
		await assertFails(setDoc(doc(as(VIEWER), 'shares', 't'), share(VIEWER.uid, 7)));
		await assertFails(setDoc(doc(as(STRANGER), 'shares', 't'), share(STRANGER.uid, 7)));
		await assertFails(setDoc(doc(anyone(), 'shares', 't'), share('nobody', 7)));
	});

	test('whoever has the link opens it, without an account, until it expires', async () => {
		await seed(async (db) => {
			await setDoc(doc(db, 'shares', 'good'), share(OWNER.uid, 7));
			await setDoc(doc(db, 'shares', 'old'), share(OWNER.uid, -1));
		});
		await assertSucceeds(getDoc(doc(anyone(), 'shares', 'good')));
		await assertFails(getDoc(doc(anyone(), 'shares', 'old')));
		await assertFails(getDoc(doc(as(CARER), 'shares', 'old')));
		// The parents still see an expired one in their list, to clear it away.
		await assertSucceeds(getDoc(doc(as(PARTNER), 'shares', 'old')));
	});

	test('only the family’s parents list them', async () => {
		await seed((db) => setDoc(doc(db, 'shares', 'good'), share(OWNER.uid, 7)));
		const mine = (db: Firestore) => getDocs(query(collection(db, 'shares'), where('wid', '==', W)));
		await assertSucceeds(mine(as(PARTNER)));
		await assertFails(mine(as(CARER)));
		await assertFails(mine(as(STRANGER)));
		await assertFails(mine(anyone()));
		await assertFails(getDocs(collection(as(OWNER), 'shares')));
		await assertFails(getDocs(collection(anyone(), 'shares')));
	});

	test('a link is never changed; a parent cancels it', async () => {
		await seed((db) => setDoc(doc(db, 'shares', 'good'), share(OWNER.uid, 7)));
		await assertFails(updateDoc(doc(as(OWNER), 'shares', 'good'), { topics: [] }));
		await assertFails(deleteDoc(doc(anyone(), 'shares', 'good')));
		await assertFails(deleteDoc(doc(as(CARER), 'shares', 'good')));
		await assertSucceeds(deleteDoc(doc(as(PARTNER), 'shares', 'good')));
	});
});

describe('the account’s own document', () => {
	beforeEach(family);
	const mine = (who: { uid: string; email: string }, uid = who.uid) => doc(as(who), 'users', uid);

	test('a member points it at their family, and reads it', async () => {
		await assertSucceeds(setDoc(mine(PARTNER), { workspaceId: W, name: 'Mom', email: 'x' }));
		await assertSucceeds(getDoc(mine(PARTNER)));
		await assertFails(getDoc(mine(PARTNER, OWNER.uid)));
		await assertFails(setDoc(mine(PARTNER, OWNER.uid), { workspaceId: W }));
		await assertFails(getDoc(doc(anyone(), 'users', OWNER.uid)));
	});

	test('it holds the three fields and nothing else', async () => {
		await assertFails(setDoc(mine(OWNER), { workspaceId: W, notes: 'x'.repeat(1000) }));
	});

	test('someone who is in no family stores nothing', async () => {
		await assertSucceeds(getDoc(mine(STRANGER)));
		await assertFails(setDoc(mine(STRANGER), { workspaceId: W, name: 'X', email: 'x' }));
		await assertFails(setDoc(mine(STRANGER), { workspaceId: null }));
		await assertFails(setDoc(mine(STRANGER), { name: 'X' }));
	});

	test('a removed member clears the pointer they had', async () => {
		await seed((db) => setDoc(doc(db, 'users', STRANGER.uid), { workspaceId: W }));
		await assertSucceeds(setDoc(mine(STRANGER), { workspaceId: null }, { merge: true }));
	});
});

describe('everything else', () => {
	test('a collection the rules do not name is closed', async () => {
		await assertFails(setDoc(doc(as(OWNER), 'other', 'x'), { a: 1 }));
		await assertFails(getDoc(doc(as(OWNER), 'other', 'x')));
	});
});
