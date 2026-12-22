<script lang="ts">
	// A new version of the app is downloaded and waiting (a new service worker).
	// It takes over by itself when that costs nothing: right after the app opens,
	// or when it goes to the background. While the app is in use this pill asks
	// instead. Without either, Android would keep the old version for days: it
	// keeps an installed app alive, and a waiting version starts only once every
	// window of the old one is closed.
	import { RefreshCw } from '@lucide/svelte';
	import { page } from '$app/state';
	import { t } from '#lib/i18n.ts';
	import { session } from '#lib/session.svelte.ts';
	import { store } from '#lib/store.svelte.ts';
	import { canUpdateQuietly, updatesHeld } from '#lib/update.ts';

	let waiting = $state<ServiceWorker | null>(null);
	// The new version has taken over (another window of the app asked for it)
	// while this window still runs the old one: it only has to reload.
	let taken = $state(false);
	// This window asked for the update: it reloads the moment the new version is in.
	let asked = false;
	const inApp = $derived(session.status === 'ready' || session.status === 'demo');

	$effect(() => {
		if (!('serviceWorker' in navigator)) return;
		const sw = navigator.serviceWorker;
		let reg: ServiceWorkerRegistration | undefined;
		// Only an update replaces a controller; the very first install doesn't.
		const offer = (w: ServiceWorker | null) => {
			if (w && sw.controller) waiting = w;
		};
		sw.ready.then((r) => {
			reg = r;
			offer(r.waiting);
			r.addEventListener('updatefound', () => {
				const w = r.installing;
				w?.addEventListener('statechange', () => w.state === 'installed' && offer(w));
			});
		});
		// Check for a new deploy whenever the app comes back to the foreground.
		const onVisible = () => {
			if (document.visibilityState === 'visible') reg?.update().catch(() => {});
		};
		const onController = () => {
			if (asked) location.reload();
			// Another window's doing: this one reloads when that costs nothing (below).
			else taken = true;
		};
		document.addEventListener('visibilitychange', onVisible);
		sw.addEventListener('controllerchange', onController);
		return () => {
			document.removeEventListener('visibilitychange', onVisible);
			sw.removeEventListener('controllerchange', onController);
		};
	});

	let reloading = false;
	function update() {
		if (reloading) return;
		if (taken) {
			reloading = true;
			location.reload();
		} else if (waiting) {
			// The new worker takes over, and the page reloads once it has (above).
			asked = true;
			waiting.postMessage('SKIP_WAITING');
		}
	}

	let touched = false;
	$effect(() => {
		const onTouch = () => (touched = true);
		const options = { capture: true, once: true };
		window.addEventListener('pointerdown', onTouch, options);
		window.addEventListener('keydown', onTouch, options);
		return () => {
			window.removeEventListener('pointerdown', onTouch, options);
			window.removeEventListener('keydown', onTouch, options);
		};
	});

	$effect(() => {
		if (!waiting && !taken) return;
		// Read here, so the check runs again when a sheet closes or an Undo runs out.
		const moment = { inApp, open: !!page.state.sheet || !!store.toast?.undo };
		const quietly = () => {
			const hidden = document.visibilityState === 'hidden';
			const busy = moment.open || updatesHeld();
			if (canUpdateQuietly({ inApp: moment.inApp, busy, hidden, touched })) update();
		};
		quietly();
		document.addEventListener('visibilitychange', quietly);
		return () => document.removeEventListener('visibilitychange', quietly);
	});
</script>

{#if waiting || taken}
	<button
		class="fixed top-[max(env(safe-area-inset-top),0.75rem)] left-1/2 z-50 flex h-11 w-max -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold whitespace-nowrap text-bg shadow-card active:scale-95"
		onclick={update}
	>
		<RefreshCw size={15} />
		{t.shell.update}
	</button>
{/if}
