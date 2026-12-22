<script lang="ts">
	// The tummy time tile of Home: today's minutes against the target for the age
	// (no target once the baby moves on its own), and a start button with the
	// day's progress around it.
	import { MIN } from '#lib/format.ts';
	import { lookup, tummyGuide, tummyTargetMin } from '#lib/guidance/tables.ts';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { Play } from '@lucide/svelte';
	import Widget from '../Widget.svelte';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let { card, home }: { card: CardBase; home: HomeDay } = $props();

	const tummyTarget = $derived(lookup(tummyTargetMin, home.age));
	const tummyHint = $derived(lookup(tummyGuide, home.age).hint);
	const tummyMin = $derived(Math.round(home.sum.tummyMs / MIN));
	const tummies = $derived(
		home.events.filter((e) => e.type === 'tummy' && e.start >= home.day).length
	);
	const C = 2 * Math.PI * 21;
	const mobile = $derived(!!store.baby.mobile);
</script>

{#snippet tummyStart()}
	<!-- today's progress around the button; asleep or at the breast there's nothing to start -->
	<button
		class="relative grid size-11 place-items-center rounded-full bg-tummy-soft text-ink active:scale-95 disabled:text-ink/30"
		aria-label={t.widgets.tummy.startNow}
		disabled={!home.acting || !!store.activeSleep || !!store.activeFeed || !!store.activeTummy}
		onclick={() => {
			tick();
			store.startTummy(Date.now());
		}}
	>
		<svg viewBox="0 0 48 48" class="absolute inset-0 size-full -rotate-90">
			<circle
				cx="24"
				cy="24"
				r="21"
				fill="none"
				stroke="var(--tummy)"
				stroke-width="4"
				opacity="0.25"
			></circle>
			<circle
				cx="24"
				cy="24"
				r="21"
				fill="none"
				stroke="var(--tummy)"
				stroke-width="4"
				stroke-linecap="round"
				stroke-dasharray="{mobile ? 0 : Math.min(1, tummyMin / tummyTarget) * C} {C}"
			></circle>
		</svg>
		{#if home.acting}<Play size={18} fill="currentColor" />{/if}
	</button>
{/snippet}

<Widget
	{...card}
	href={home.href('tummy')}
	value={mobile ? `${tummyMin} min` : `${tummyMin} / ${tummyTarget} min`}
	sub={mobile
		? tummies
			? t.widgets.tummy.timesNoTarget(tummies, home.isToday)
			: t.widgets.tummy.floorPlay
		: tummies
			? `${t.widgets.tummy.times(tummies, home.isToday)} · ${tummyHint}`
			: tummyHint}
	aside={tummyStart}
/>
