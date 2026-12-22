// Who is signed in and which workspace they belong to.
import {
	GoogleAuthProvider,
	onAuthStateChanged,
	signInWithPopup,
	signOut,
	type User
} from 'firebase/auth';
import { resolve } from '$app/paths';
import * as cloud from './cloud';
import { auth, configured } from './firebase';
import { t } from './i18n';
import { store } from './store.svelte';
import type { BabyProfile, Member, Role } from './types';

const DEMO_FLAG = 'drimo-demo';
const denied = (e: unknown) => (e as { code?: string }).code === 'permission-denied';
const WID_KEY = 'drimo-wid-';

export type Status = 'loading' | 'signedOut' | 'needsWorkspace' | 'ready' | 'demo';

class Session {
	status = $state<Status>('loading');
	user = $state<User | null>(null);
	error = $state<string | null>(null);
	/**
	 * The account's workspace couldn't be looked up (offline, a bad connection):
	 * not known to have none. Onboarding offers `retry()` then, not "create a
	 * new family", which would point the account at an empty one.
	 */
	loadFailed = $state(false);
	/**
	 * This copy already has its family and this account isn't in it: nothing
	 * to set up here, the way in is an invitation.
	 */
	started = $state(false);

	constructor() {
		if (typeof window === 'undefined') return;
		store.onDenied = () => this.removed();
		if (localStorage.getItem(DEMO_FLAG)) this.#enterDemo();
		// No Firebase project in .env: only the demo can run.
		if (!configured) {
			if (this.status !== 'demo') this.status = 'signedOut';
			return;
		}
		onAuthStateChanged(auth, (user) => this.#onUser(user));
	}

	get me(): (Member & { email: string }) | null {
		const u = this.user;
		if (!u) return null;
		// The fallback is saved as the member's name, in this phone's language.
		const name = u.displayName?.split(' ')[0] || u.email?.split('@')[0] || t.messages.session.me;
		return { id: u.uid, name, initial: name[0].toUpperCase(), email: u.email ?? '' };
	}

	async #onUser(user: User | null) {
		this.user = user;
		this.loadFailed = false;
		this.started = false;
		if (!user) {
			if (this.status !== 'demo') this.status = 'signedOut';
			return;
		}
		localStorage.removeItem(DEMO_FLAG);
		// Remembered workspace: instant start, also when offline.
		const known = localStorage.getItem(WID_KEY + user.uid);
		if (known) return this.#enterCloud(known);
		await this.#lookup(user);
	}

	async #lookup(user: User) {
		try {
			const wid = await cloud.userWorkspace(user.uid);
			if (this.user?.uid !== user.uid) return;
			this.error = null;
			if (wid) return this.#enterCloud(wid);
			// Not known (offline): the setup is offered, and the rules have the last word.
			const started = await cloud.familyStarted().catch(() => false);
			if (this.user?.uid !== user.uid) return;
			this.started = started;
			this.status = 'needsWorkspace';
		} catch (e) {
			console.error(e);
			if (this.user?.uid !== user.uid) return;
			this.loadFailed = !denied(e);
			this.error = denied(e) ? t.messages.session.notAllowed : t.messages.session.loadFailed;
			this.status = 'needsWorkspace';
		}
	}

	/** Look the account's workspace up again, after `loadFailed`. */
	async retry() {
		const user = this.user;
		if (!user) return;
		this.loadFailed = false;
		this.error = null;
		this.status = 'loading';
		await this.#lookup(user);
	}

	#enterCloud(wid: string) {
		localStorage.setItem(WID_KEY + this.user!.uid, wid);
		store.useCloud(wid, this.user!.uid);
		this.status = 'ready';
	}

	#enterDemo() {
		store.useDemo();
		this.status = 'demo';
	}

	async signIn() {
		this.error = null;
		if (!configured) {
			this.error = t.messages.session.notConfigured;
			return;
		}
		try {
			// Always show the account picker: phones often have several Google accounts.
			const provider = new GoogleAuthProvider();
			provider.setCustomParameters({ prompt: 'select_account' });
			await signInWithPopup(auth, provider);
		} catch (e) {
			const code = (e as { code?: string }).code ?? 'unknown';
			if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
			console.error(e);
			const m = t.messages.session;
			const reasons: Record<string, string> = {
				'auth/unauthorized-domain': m.unauthorizedDomain(location.hostname),
				'auth/popup-blocked': m.popupBlocked,
				'auth/network-request-failed': m.offline,
				'auth/operation-not-allowed': m.googleOff
			};
			this.error = reasons[code] ?? m.signInFailed(code);
		}
	}

	async signOut() {
		await signOut(auth);
		this.loadFailed = false;
		store.useDemo();
		this.status = 'signedOut';
	}

	startDemo() {
		localStorage.setItem(DEMO_FLAG, '1');
		this.#enterDemo();
	}

	leaveDemo() {
		localStorage.removeItem(DEMO_FLAG);
		this.status = this.user ? 'needsWorkspace' : 'signedOut';
	}

	async createWorkspace(baby: BabyProfile) {
		const me = this.me;
		if (!me) return;
		// Not known whether the account already has a family: creating one now
		// could strand it. Look it up first.
		if (this.loadFailed) {
			this.error = t.messages.session.loadFirst;
			return;
		}
		this.error = null;
		try {
			const wid = await cloud.createWorkspace(me, baby);
			this.#enterCloud(wid);
		} catch (e) {
			console.error(e);
			// Refused: someone started the family in the meantime.
			if (denied(e)) this.started = true;
			this.error = denied(e) ? t.messages.session.notAllowed : t.messages.session.createFailed;
		}
	}

	async join(wid: string, code: string, role: Role = 'parent') {
		const me = this.me;
		if (!me) return;
		this.error = null;
		try {
			await cloud.joinWorkspace(wid, code, me, role);
			this.#enterCloud(wid);
		} catch (e) {
			console.error(e);
			this.error = t.messages.session.inviteInvalid;
		}
	}

	async invite(role: Role = 'parent'): Promise<string | null> {
		if (!store.workspaceId || !this.user) return null;
		const code = await cloud.createInvite(store.workspaceId, this.user.uid, role);
		const r = role === 'parent' ? '' : `&r=${role}`;
		return `${location.origin}${resolve('/join')}?w=${store.workspaceId}&c=${code}${r}`;
	}

	/** Removed from the family by a parent: this phone forgets the workspace. */
	removed() {
		if (!this.user) return;
		localStorage.removeItem(WID_KEY + this.user.uid);
		// Also the account's own pointer, or the next start would walk back in and be refused again.
		cloud.forgetWorkspace(this.user.uid).catch((e) => console.warn('forget workspace', e));
		store.useDemo();
		this.error = t.messages.session.removed;
		this.status = 'needsWorkspace';
	}
}

export const session = new Session();
