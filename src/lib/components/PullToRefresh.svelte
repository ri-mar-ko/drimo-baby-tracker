<script lang="ts">
	// Pull down at the top of a page to refresh: checks for a new deploy, switches
	// to it if there is one, and reloads either way. The browser's own gesture is
	// off (overscroll-behavior in app.css) and doesn't exist in an installed app.
	import { RefreshCw } from '@lucide/svelte';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';

	/** Finger travel is halved; the chip has to come down this far to refresh. */
	const TRIGGER = 64;
	const MAX = 96;

	let pull = $state(0);
	let dragging = $state(false);
	let refreshing = $state(false);
	const armed = $derived(pull >= TRIGGER);

	let startX = 0;
	let startY = 0;
	let tracking = false;

	// Sheets, the tab bar, drag surfaces (rings, sliders) and scrolled lists keep their touch.
	function blocked(target: EventTarget | null): boolean {
		for (let el = target as Element | null; el && el !== document.body; el = el.parentElement) {
			const cs = getComputedStyle(el);
			if (cs.position === 'fixed' || cs.touchAction === 'none') return true;
			if (el.scrollTop > 0) return true;
		}
		return false;
	}

	function start(e: TouchEvent) {
		tracking = !refreshing && e.touches.length === 1 && window.scrollY <= 0 && !blocked(e.target);
		if (!tracking) return;
		startX = e.touches[0].clientX;
		startY = e.touches[0].clientY;
	}

	function move(e: TouchEvent) {
		if (!tracking) return;
		const dx = e.touches[0].clientX - startX;
		const dy = e.touches[0].clientY - startY;
		if (!dragging) {
			// Scrolled, moved up or sideways (day swipe): not a pull.
			if (window.scrollY > 0 || dy < -6 || Math.abs(dx) > Math.max(12, dy)) {
				tracking = false;
				return;
			}
			if (dy < 12) return;
			dragging = true;
		}
		const was = armed;
		pull = Math.max(0, Math.min(MAX, (dy - 12) / 2));
		if (armed && !was) tick();
	}

	function end() {
		if (!tracking) return;
		tracking = false;
		dragging = false;
		if (armed) refresh();
		else pull = 0;
	}

	async function refresh() {
		refreshing = true;
		pull = TRIGGER;
		const started = Date.now();
		let waiting: ServiceWorker | null = null;
		try {
			const reg = await navigator.serviceWorker?.getRegistration();
			if (reg) {
				// Offline or slow: don't hang on the check.
				await Promise.race([reg.update(), new Promise((r) => setTimeout(r, 4000))]);
				waiting = reg.waiting ?? (await installed(reg));
			}
		} catch {
			// no network: reload what we have
		}
		// Long enough to see that something happened.
		await new Promise((r) => setTimeout(r, Math.max(0, 500 - (Date.now() - started))));
		if (waiting && navigator.serviceWorker.controller) {
			// UpdatePill reloads on controllerchange; reload anyway if that never comes.
			waiting.postMessage('SKIP_WAITING');
			setTimeout(() => location.reload(), 3000);
		} else location.reload();
	}

	/** A worker found by the check is still installing: wait for it, briefly. */
	function installed(reg: ServiceWorkerRegistration): Promise<ServiceWorker | null> {
		const w = reg.installing;
		if (!w) return Promise.resolve(null);
		return new Promise((resolve) => {
			const timer = setTimeout(() => resolve(null), 8000);
			w.addEventListener('statechange', () => {
				if (w.state === 'installed') resolve(w);
				else if (w.state === 'redundant') resolve(null);
				else return;
				clearTimeout(timer);
			});
		});
	}
</script>

<svelte:window
	ontouchstart={start}
	ontouchmove={move}
	ontouchend={end}
	ontouchcancel={() => {
		tracking = dragging = false;
		if (!refreshing) pull = 0;
	}}
/>

{#if pull > 0 || refreshing}
	<div
		class={[
			'pointer-events-none fixed top-[max(env(safe-area-inset-top),0.5rem)] left-1/2 z-50 -ml-5 grid size-10 place-items-center rounded-full bg-card shadow-card',
			!dragging && 'transition-[transform,opacity] duration-200',
			armed ? 'text-ink' : 'text-muted'
		]}
		style:transform="translateY({pull - 48}px)"
		style:opacity={Math.min(1, pull / 32)}
		role="status"
		aria-label={refreshing ? t.shell.refreshing : undefined}
	>
		<span
			class={refreshing ? 'animate-spin' : ''}
			style:rotate={refreshing ? null : `${pull * 4}deg`}
		>
			<RefreshCw size={18} strokeWidth={armed ? 2.6 : 2} />
		</span>
	</div>
{/if}
