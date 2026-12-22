<script lang="ts">
	// What is running right now: a sleep or a breastfeed is its live card with
	// the controls, and a running tummy time has one too. While the baby is awake
	// there is no card: how long the baby is up, the feed deadline and the wake
	// window are on the sleep and feeding widgets.
	import { resolve } from '$app/paths';
	import { clock } from '#lib/clock.svelte.ts';
	import { MIN, ageDays, duration } from '#lib/format.ts';
	import { lookup, tummyGuide, tummyTargetMin } from '#lib/guidance/tables.ts';
	import { feedToday } from '#lib/homeWidgets.ts';
	import { t } from '#lib/i18n.ts';
	import { focusQuery, slugFor, type FocusType } from '#lib/periods.ts';
	import { daySummary } from '#lib/stats.ts';
	import { store } from '#lib/store.svelte.ts';
	import LiveCard from './LiveCard.svelte';

	let { day }: { day: number } = $props();

	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const age = $derived(ageDays(store.baby.birthDate, now));
	const asleep = $derived(!!store.activeSleep);
	const feeding = $derived(store.activeFeed?.data.kind === 'breast');

	const sum = $derived(
		daySummary(
			store.eventsOn(day, now),
			day,
			now,
			store.baby.nightStartHour,
			store.baby.nightEndHour
		)
	);
	// A running tummy time shows today's total next to its timer.
	const tummyMin = $derived(Math.round(sum.tummyMs / MIN));
	// While a card runs, its widget steps aside: the card carries the widget's
	// number for today (the running one counted in) and the way into the detail.
	const href = (type: FocusType) =>
		resolve('/overview/[type]', { type: slugFor(type) }) + focusQuery('day', day);
</script>

<!-- Both can run after two phones sync (a sleep on one, a breastfeed on the
     other): each keeps its card, so the feed can be finished from here. -->
{#if asleep}
	<LiveCard
		kind="sleep"
		stat={{ label: t.widgets.sleep.sleptToday, value: duration(sum.sleepMs) }}
		href={href('sleep')}
	/>
{/if}
{#if feeding}
	<LiveCard kind="feed" stat={feedToday(sum, store.baby.feedingType)} href={href('feed')} />
{/if}
{#if store.activeTummy}
	<LiveCard
		kind="tummy"
		todayMin={tummyMin}
		targetMin={store.baby.mobile ? 0 : lookup(tummyTargetMin, age)}
		hint={store.baby.mobile ? '' : lookup(tummyGuide, age).hint}
	/>
{/if}
