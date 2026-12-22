<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { ChevronLeft, X } from '@lucide/svelte';
	import { pushState } from '$app/navigation';
	import { page } from '$app/state';
	import { t } from '#lib/i18n.ts';

	let {
		open,
		title,
		onclose,
		onback,
		children
	}: {
		open: boolean;
		title?: string;
		onclose: () => void;
		onback?: () => void;
		children: Snippet;
	} = $props();

	// The Android back button should close the sheet, not navigate the page
	// underneath: opening adds a shallow history entry, back pops it.
	// The entry arrives a moment after it is asked for (pushState is async), so
	// "our entry is gone" only counts once it has been seen: a sheet mounted
	// already open (the calendar) used to read the gap as a back press and close.
	let pushed = false;
	let seen = false;
	let gone = false;
	$effect(() => {
		if (open && !pushed) {
			pushed = true;
			seen = false;
			Promise.resolve(pushState('', { sheet: true })).then(() => {
				// Closed or unmounted before the entry existed: take it back out.
				if ((gone || !pushed) && page.state.sheet) history.back();
			});
		} else if (!open && pushed) {
			// Closed from inside (X, backdrop, save): drop our history entry.
			pushed = false;
			if (page.state.sheet) history.back();
		}
	});
	$effect(() => {
		if (page.state.sheet) {
			if (pushed) seen = true;
		} else if (pushed && seen) {
			// Our entry was popped by the back button: close.
			pushed = false;
			seen = false;
			onclose();
		}
	});
	$effect(() => () => {
		// Unmounted while open (e.g. calendar picked a date).
		gone = true;
		if (pushed && page.state.sheet) {
			pushed = false;
			history.back();
		}
	});

	// Swipe down on the header to dismiss.
	let dragY = $state(0);
	let startY = $state<number | null>(null);

	function down(e: PointerEvent) {
		startY = e.clientY;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function move(e: PointerEvent) {
		if (startY !== null) dragY = Math.max(0, e.clientY - startY);
	}
	function up() {
		if (dragY > 90) onclose();
		dragY = 0;
		startY = null;
	}
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onclose()} />

{#if open}
	<div class="fixed inset-0 z-40">
		<button
			class="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
			transition:fade={{ duration: 180 }}
			onclick={onclose}
			aria-label={t.ui.sheet.close}
			tabindex="-1"
		></button>
		<div
			class="absolute inset-x-0 bottom-0 mx-auto flex max-h-[92dvh] max-w-[480px] flex-col rounded-t-[28px] bg-bg shadow-card"
			style:transform="translateY({dragY}px)"
			style:transition={startY === null ? 'transform 200ms ease' : 'none'}
			transition:fly={{ y: 400, duration: 260, opacity: 1 }}
			role="dialog"
			aria-modal="true"
			aria-label={title}
		>
			<div
				class="shrink-0 touch-none px-4 pt-2.5 pb-1"
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={up}
				role="presentation"
			>
				<div class="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line"></div>
				<div class="flex min-h-11 items-center gap-2">
					{#if onback}
						<button
							class="-ml-1 grid size-11 place-items-center rounded-full text-muted"
							onclick={onback}
							onpointerdown={(e) => e.stopPropagation()}
							aria-label={t.ui.sheet.back}
						>
							<ChevronLeft size={22} />
						</button>
					{/if}
					<h2 class="flex-1 text-lg font-semibold">{title}</h2>
					<button
						class="grid size-11 place-items-center rounded-full bg-card-2 text-muted"
						onclick={onclose}
						onpointerdown={(e) => e.stopPropagation()}
						aria-label={t.ui.sheet.close}
					>
						<X size={18} />
					</button>
				</div>
			</div>
			<div class="overflow-y-auto px-4 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
				{@render children()}
			</div>
		</div>
	</div>
{/if}
