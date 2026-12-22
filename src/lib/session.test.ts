import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
	const data = new Map<string, string>();
	// The session starts only in a browser.
	globalThis.window = {} as Window & typeof globalThis;
	globalThis.localStorage = {
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => void data.set(k, v),
		removeItem: (k: string) => void data.delete(k),
		clear: () => data.clear()
	} as Storage;
	return {
		onUser: null as null | ((u: unknown) => Promise<void>),
		userWorkspace: vi.fn(),
		familyStarted: vi.fn(() => Promise.resolve(false)),
		createWorkspace: vi.fn(),
		useCloud: vi.fn()
	};
});

vi.mock('firebase/auth', () => ({
	GoogleAuthProvider: class {},
	onAuthStateChanged: (_auth: unknown, cb: (u: unknown) => Promise<void>) => (m.onUser = cb),
	signInWithPopup: vi.fn(),
	signOut: vi.fn()
}));
vi.mock('./firebase', () => ({ auth: {}, configured: true }));
vi.mock('./cloud', () => ({
	userWorkspace: m.userWorkspace,
	familyStarted: m.familyStarted,
	createWorkspace: m.createWorkspace,
	forgetWorkspace: vi.fn(() => Promise.resolve())
}));
vi.mock('./store.svelte', () => ({ store: { useCloud: m.useCloud, useDemo: vi.fn() } }));

import { session } from './session.svelte';

const user = { uid: 'u1', displayName: 'Alex Novák', email: 'a@example.com' };
const offline = Object.assign(new Error('offline'), { code: 'unavailable' });
const denied = Object.assign(new Error('no'), { code: 'permission-denied' });

beforeEach(() => {
	localStorage.clear();
	vi.clearAllMocks();
});

describe('session: looking up the account on sign-in', () => {
	it('a failed lookup is not "no family yet": no create, and retry finds it', async () => {
		m.userWorkspace.mockRejectedValueOnce(offline);
		await m.onUser!(user);
		expect(session.status).toBe('needsWorkspace');
		expect(session.loadFailed).toBe(true);

		// The create form can't strand the account's real family meanwhile.
		await session.createWorkspace({} as never);
		expect(m.createWorkspace).not.toHaveBeenCalled();

		m.userWorkspace.mockResolvedValueOnce('w1');
		await session.retry();
		expect(session.loadFailed).toBe(false);
		expect(session.status).toBe('ready');
		expect(m.useCloud).toHaveBeenCalledWith('w1', 'u1');
	});

	it('retry that fails again stays in the retry state', async () => {
		m.userWorkspace.mockRejectedValueOnce(offline);
		await m.onUser!(user);
		m.userWorkspace.mockRejectedValueOnce(offline);
		const pending = session.retry();
		expect(session.status).toBe('loading');
		await pending;
		expect(session.loadFailed).toBe(true);
		expect(session.status).toBe('needsWorkspace');
	});

	it('a refused account is not a load failure', async () => {
		m.userWorkspace.mockRejectedValueOnce(denied);
		await m.onUser!(user);
		expect(session.loadFailed).toBe(false);
		expect(session.error).toMatch(/svoju rodinu má/);
	});

	it('an account outside the family this copy already has is sent for an invitation', async () => {
		m.userWorkspace.mockResolvedValueOnce(null);
		m.familyStarted.mockResolvedValueOnce(true);
		await m.onUser!(user);
		expect(session.started).toBe(true);
		expect(session.status).toBe('needsWorkspace');
		expect(session.loadFailed).toBe(false);
	});

	it('offers the setup when it is not known whether the family exists', async () => {
		m.userWorkspace.mockResolvedValueOnce(null);
		m.familyStarted.mockRejectedValueOnce(offline);
		await m.onUser!(user);
		expect(session.started).toBe(false);
		expect(session.status).toBe('needsWorkspace');
	});

	it('a family started by someone else in the meantime is said so', async () => {
		m.userWorkspace.mockResolvedValueOnce(null);
		m.createWorkspace.mockRejectedValueOnce(denied);
		await m.onUser!(user);
		await session.createWorkspace({} as never);
		expect(session.started).toBe(true);
		expect(session.error).toMatch(/svoju rodinu má/);
	});

	it('an account with no family goes on to create one', async () => {
		m.userWorkspace.mockResolvedValueOnce(null);
		m.createWorkspace.mockResolvedValueOnce('w2');
		await m.onUser!(user);
		expect(session.loadFailed).toBe(false);
		expect(session.status).toBe('needsWorkspace');
		await session.createWorkspace({} as never);
		expect(m.createWorkspace).toHaveBeenCalled();
		expect(session.status).toBe('ready');
	});
});
