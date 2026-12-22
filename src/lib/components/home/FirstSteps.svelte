<script lang="ts">
	// First minutes of a new family: where to tap, and the partner invite. Gone
	// once there are a few entries, or after "Got it" (remembered per workspace
	// on this phone).
	import { ChevronRight } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';

	/** Enough entries that the rows explain themselves. */
	const FEW = 5;

	const key = $derived(`drimo-first-steps-${store.workspaceId ?? 'demo'}`);
	let dismissedKey = $state<string | null>(null);
	const dismissed = $derived(dismissedKey === key || localStorage.getItem(key) === '1');
	const shown = $derived(store.loaded && store.live.length < FEW && !dismissed);
	const feeding = $derived(store.baby.feedingType);
	// Only while nobody else has joined the workspace yet.
	const invite = $derived(store.mode === 'cloud' && store.members.length < 2);

	// Once a family has its few entries the card is done for good on this phone,
	// also if entries are deleted later (read back on the next start).
	$effect(() => {
		if (store.live.length >= FEW) localStorage.setItem(key, '1');
	});

	function dismiss() {
		localStorage.setItem(key, '1');
		dismissedKey = key;
	}
</script>

{#if shown}
	<div class="rounded-[24px] bg-accent/25 p-4 text-[15px] leading-snug">
		<p>
			<b>{t.home.firstSteps.welcome}</b>
			{#if feeding === 'formula'}
				{t.home.firstSteps.startFormula.before}<b>▶</b>{t.home.firstSteps.startFormula.after}
			{:else}
				{t.home.firstSteps.start.before}<b>▶</b>{t.home.firstSteps.start.after}
			{/if}
			{t.home.firstSteps.rest.before}<b>+</b>{t.home.firstSteps.rest.after}
		</p>
		<div class="mt-2 flex items-center justify-end gap-2">
			{#if invite}
				<a
					href={resolve('/settings/family')}
					class="-ml-1 flex h-11 min-w-0 flex-1 items-center gap-0.5 font-medium underline-offset-2 active:underline"
				>
					<span class="truncate">{t.home.firstSteps.invite}</span>
					<ChevronRight size={16} class="shrink-0" />
				</a>
			{/if}
			<button
				class="h-11 shrink-0 rounded-full bg-card px-5 font-semibold shadow-card active:scale-95"
				onclick={dismiss}>{t.home.gotIt}</button
			>
		</div>
	</div>
{/if}
