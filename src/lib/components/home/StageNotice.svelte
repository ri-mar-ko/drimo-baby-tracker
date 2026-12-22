<script lang="ts">
	// A new stage is never silent: this stays on Home until it's been read, on
	// each phone. Reaching birth weight is confirmed here. Where the stage suggests
	// a looser feed limit it is offered; the limit changes only on that tap.
	import { ageDays, MIN } from '#lib/format.ts';
	import { clock } from '#lib/clock.svelte.ts';
	import {
		isLowBirthWeight,
		reachedBirthWeight,
		stageIndex,
		stageOffer,
		stages
	} from '#lib/guidance/stages.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { untrack } from 'svelte';
	import StagePlan from '../StagePlan.svelte';
	import Icon from '../ui/Icon.svelte';

	const KEY = 'drimo-stage-seen';
	const stored = localStorage.getItem(KEY);
	let seen = $state<number | null>(stored === null ? null : Number(stored));
	let planOpen = $state(false);

	const age = $derived(ageDays(store.baby.birthDate, Math.floor(clock.now / MIN) * MIN));
	const current = $derived(stageIndex({ ageDays: age, ...store.limit }));
	const weightBack = $derived(
		store.canManage &&
			!store.baby.weightRegained &&
			age >= 14 &&
			(!isLowBirthWeight(store.baby.birthWeightG) || !!store.baby.wakingReleased) &&
			reachedBirthWeight(store.baby.birthWeightG, store.lastWeight?.data.weightG)
	);
	const shown = $derived(
		weightBack
			? Math.max(
					1,
					stages.findLastIndex((s) => age >= s.from)
				)
			: current
	);
	const visible = $derived(weightBack || (seen !== null && current > seen));

	function remember(stage: number) {
		seen = stage;
		localStorage.setItem(KEY, String(stage));
	}

	// First run on this phone: earlier stages aren't news.
	if (stored === null) remember(untrack(() => current));

	const offer = $derived(store.canManage ? stageOffer(shown, store.baby.feedLimit) : null);
	const offers = {
		day: { text: t.home.stage.dayLimit, accept: t.home.stage.dayLimitAccept },
		off: { text: t.home.stage.offLimit, accept: t.home.stage.offLimitAccept }
	};

	/** `accept`: take the offered limit; without it everything stays as set. */
	function understood(accept = false) {
		// Read before writing: the offer is gone the moment the limit changes.
		const take = accept ? offer : null;
		if (weightBack) store.baby.weightRegained = true;
		if (take) store.baby.feedLimit = take;
		if (weightBack || take) store.saveProfile();
		remember(shown);
	}
</script>

{#if visible}
	<div class="rounded-[22px] bg-accent/30 p-3.5" role="status">
		<div class="flex items-start gap-2 text-[15px] font-semibold">
			<Icon name="star" size={22} />
			{t.home.stage.now(store.baby.name, shown + 1, stages[shown].name)}
		</div>
		<p class="mt-1 text-[13px] leading-snug">
			{weightBack ? t.home.stage.weightBack : stages[shown].news}
		</p>
		{#if offer}
			<p class="mt-1 text-[13px] leading-snug">{offers[offer].text}</p>
		{/if}
		<p class="mt-1 text-[13px] leading-snug text-muted">
			{t.home.stage.ownLimits}
		</p>
		{#if offer}
			<div class="mt-2.5 flex gap-2">
				<button
					class="h-11 flex-1 rounded-full bg-card text-sm font-medium"
					onclick={() => understood()}>{t.home.stage.keepLimit}</button
				>
				<button
					class="h-11 flex-1 rounded-full bg-ink text-sm font-medium text-bg"
					onclick={() => understood(true)}>{offers[offer].accept}</button
				>
			</div>
			<button
				class="mt-0.5 h-11 w-full text-[13px] font-medium underline"
				onclick={() => (planOpen = true)}>{t.home.stage.seePlan}</button
			>
		{:else}
			<div class="mt-2.5 flex gap-2">
				<button
					class="h-11 flex-1 rounded-full bg-card text-sm font-medium"
					onclick={() => (planOpen = true)}>{t.home.stage.seePlan}</button
				>
				<button
					class="h-11 flex-1 rounded-full bg-ink text-sm font-medium text-bg"
					onclick={() => understood()}>{t.home.gotIt}</button
				>
			</div>
		{/if}
	</div>
{/if}

<StagePlan open={planOpen} current={shown} onclose={() => (planOpen = false)} />
