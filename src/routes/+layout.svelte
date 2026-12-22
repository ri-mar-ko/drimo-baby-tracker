<script lang="ts">
	import '../app.css';
	import TabBar from '#lib/components/TabBar.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import UpdatePill from '#lib/components/UpdatePill.svelte';
	import AddSheet from '#lib/components/AddSheet.svelte';
	import Login from '#lib/components/Login.svelte';
	import Onboarding from '#lib/components/Onboarding.svelte';
	import PullToRefresh from '#lib/components/PullToRefresh.svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { configured } from '#lib/firebase.ts';
	import { homeLayout } from '#lib/homeLayout.svelte.ts';
	import { t } from '#lib/i18n.ts';
	import { push } from '#lib/push.svelte.ts';
	import { session } from '#lib/session.svelte.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const theme = $derived.by(() => {
		if (store.theme !== 'auto') return store.theme;
		const h = new Date(clock.now).getHours();
		// This phone's own dark hours, or the baby's night.
		const a = store.darkHours?.start ?? store.baby.nightStartHour;
		const b = store.darkHours?.end ?? store.baby.nightEndHour;
		return (a > b ? h >= a || h < b : h >= a && h < b) ? 'dark' : 'light';
	});
	const inApp = $derived(session.status === 'ready' || session.status === 'demo');
	// Drill-in pages (settings, report) have a back button instead of the tab bar.
	// The route, not the address: the app may be served from a folder. The
	// not-found page has no route; there the address says where it was meant to be.
	const folder = resolve('/').replace(/\/$/, '');
	const route = $derived(
		page.route.id ??
			(page.url.pathname.startsWith(folder)
				? page.url.pathname.slice(folder.length)
				: page.url.pathname)
	);
	const drillIn = $derived(/^\/(settings|report)(\/|$)/.test(route));
	// A shared report opens for anyone with the link: no sign-in, no app chrome.
	const shared = $derived(route.startsWith('/shared'));
	const tabBar = $derived(inApp && !drillIn && !shared);
	// On a wide screen Home has Journal beside it.
	const wide = $derived(inApp && route === '/');
	// While Home is being arranged its "Done" takes the bar's place.
	const arranging = $derived(homeLayout.editing && route === '/');

	afterNavigate((nav) => {
		// Sheets pop their own history entries before a page opens, so a link or
		// goto is one step deeper.
		if (nav.type === 'enter') ui.depth = 0;
		else if (nav.type === 'popstate') ui.depth = Math.max(0, ui.depth + nav.delta);
		else ui.depth++;
	});

	// Past midnight, Home and Journal move on to the new day if they were on today.
	$effect(() => store.followToday(clock.now));

	// Push reminders: keep the planned reminders in Firestore up to date, and
	// renew this phone's subscription once per workspace session.
	// Also when the day turns: the daily items are planned per day.
	const today = $derived(new Date(clock.now).toDateString());
	$effect(() => {
		void today;
		push.publish();
	});
	$effect(() => {
		if (store.workspaceId) untrack(() => push.refresh());
	});
	// Watch the cron's heartbeat only where reminders are on (each change is a read).
	$effect(() => {
		if (store.mode === 'cloud' && store.workspaceId && push.on)
			return push.watch(store.workspaceId);
	});

	// Keep the screen on while a breastfeed side is running (not while paused).
	const feeding = $derived(
		store.activeFeed?.data.kind === 'breast' &&
			store.activeFeed.data.segments.some((s) => s.end === null)
	);
	$effect(() => {
		if (!feeding || !('wakeLock' in navigator)) return;
		let lock: WakeLockSentinel | null = null;
		let done = false;
		const request = () =>
			navigator.wakeLock
				.request('screen')
				.then((l) => {
					if (done) l.release();
					else lock = l;
				})
				.catch(() => {});
		// The lock is dropped when the tab is hidden; take it again on return.
		const onVisible = () => document.visibilityState === 'visible' && request();
		request();
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			done = true;
			lock?.release();
			document.removeEventListener('visibilitychange', onVisible);
		};
	});
</script>

<svelte:head>
	<title>{inApp ? store.baby.name : t.pages.layout.title}</title>
	<meta name="theme-color" content={theme === 'dark' ? '#14120e' : '#f6f5f2'} />
</svelte:head>

<div data-theme={theme} class="min-h-dvh bg-bg font-sans text-ink">
	<div
		class={[
			'relative mx-auto min-h-dvh max-w-[480px] px-4 pt-[max(env(safe-area-inset-top),1rem)]',
			wide && 'lg:max-w-[980px]',
			tabBar ? 'pb-36' : 'pb-[max(env(safe-area-inset-bottom),1.5rem)]'
		]}
	>
		{#if shared}
			{@render children()}
		{:else if session.status === 'loading' || (session.status === 'ready' && !store.loaded)}
			<div class="grid min-h-[80dvh] place-items-center">
				<div class="size-10 animate-spin rounded-full border-4 border-line border-t-accent"></div>
			</div>
		{:else if session.status === 'signedOut'}
			<Login />
		{:else if session.status === 'needsWorkspace'}
			<Onboarding />
		{:else}
			{#if session.status === 'demo'}
				<div
					class="mb-2 flex min-h-10 items-center justify-between rounded-full bg-accent/25 py-1.5 pr-1.5 pl-4 text-sm"
				>
					<span>{t.pages.layout.demo}</span>
					<!-- without a Firebase project there is nothing to sign in to -->
					{#if configured}
						<button
							class="rounded-full bg-card px-3 py-1 font-medium"
							onclick={() => session.leaveDemo()}>{t.pages.layout.signIn}</button
						>
					{/if}
				</div>
			{/if}
			{@render children()}
		{/if}
	</div>
	{#if inApp && !shared}
		{#if tabBar && !arranging}<TabBar />{/if}
		<AddSheet />
	{/if}
	<Toast />
	<UpdatePill />
	<PullToRefresh />
</div>
