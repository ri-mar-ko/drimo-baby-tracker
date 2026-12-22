<script lang="ts">
	// The summary at the top of the page: the big number, what it counts, how it
	// compares, and on the day view the timeline of that day.
	import { MoveRight, TrendingDown, TrendingUp } from '@lucide/svelte';
	import type { FocusStats } from '#lib/focusStats.ts';
	import type { Ms, BabyEvent } from '#lib/types.ts';
	import { t } from '#lib/i18n.ts';
	import type { FocusType, Period } from '#lib/periods.ts';
	import { store } from '#lib/store.svelte.ts';
	import TypeTimeline from '#lib/components/charts/TypeTimeline.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';

	let {
		stats,
		period,
		type,
		day,
		events,
		now
	}: {
		stats: FocusStats;
		period: Period;
		type: FocusType;
		/** Midnight of the day shown. */
		day: Ms;
		events: BabyEvent[];
		now: Ms;
	} = $props();
</script>

<!-- A comparison ("↑ 12 min vs. yesterday"): the arrow as a trend icon, green when
     it went up and red when it went down, so better or worse reads at a glance.
     Grey where up or down is neither (`plain`), and when nothing changed. -->
{#snippet trend(text: string, plain = false)}
	{@const m = text.match(/^(.*?)([↑↓→])\s*(.*)$/)}
	{#if m}
		{m[1]}<span
			class={[
				'mr-0.5 inline-flex align-[-3px]',
				plain || m[2] === '→' ? 'text-muted' : m[2] === '↑' ? 'text-up' : 'text-down'
			]}
			aria-hidden="true"
		>
			{#if m[2] === '↑'}<TrendingUp
					size={15}
					strokeWidth={2.6}
				/>{:else if m[2] === '↓'}<TrendingDown size={15} strokeWidth={2.6} />{:else}<MoveRight
					size={15}
					strokeWidth={2.2}
				/>{/if}
		</span><span class="sr-only"
			>{m[2] === '↑' ? t.overview.more : m[2] === '↓' ? t.overview.less : ''}</span
		>
		{m[3]}
	{:else}{text}{/if}
{/snippet}

<div class="rounded-[28px] bg-card p-5 shadow-card">
	<div class="tnum text-[34px] leading-tight font-semibold tracking-tight">
		{#if stats.heroCounts}
			<span class="inline-flex items-center gap-1.5"
				><Icon name="wet" size={30} />{stats.heroCounts.wet}</span
			>
			<span class="ml-3 inline-flex items-center gap-1.5"
				><Icon name="dirty" size={30} />{stats.heroCounts.dirty}</span
			>
		{:else}{stats.hero}{/if}
	</div>
	<div class="text-sm text-muted">{stats.heroSub}</div>
	{#if stats.comparisons.length}
		<div class="mt-2 flex flex-wrap gap-1.5">
			{#each stats.comparisons as c (c)}
				<span class="tnum rounded-full bg-card-2 px-2.5 py-1 text-xs"
					>{@render trend(c, stats.plainComparisons?.includes(c))}</span
				>
			{/each}
		</div>
	{/if}

	{#if period === 'day'}
		<div class="mt-5">
			<TypeTimeline
				{type}
				{day}
				{events}
				{now}
				nightStartHour={store.baby.nightStartHour}
				nightEndHour={store.baby.nightEndHour}
			/>
		</div>
	{/if}
</div>
