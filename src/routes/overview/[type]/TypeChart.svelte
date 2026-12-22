<script lang="ts">
	// The week and month chart of one event type, a bar a day against its usual range
	// or target. A tapped day is shared with the other charts of the page (`selected`).
	import { HOUR, MIN, duration } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import type { FocusType } from '#lib/periods.ts';
	import type { DaySummary } from '#lib/stats.ts';
	import type { Ms } from '#lib/types.ts';
	import DayChart from '#lib/components/charts/DayChart.svelte';

	let {
		type,
		days,
		todayIndex,
		sums,
		sleepBand,
		feedBand,
		diaperT,
		tummyT,
		selected = $bindable()
	}: {
		type: FocusType;
		days: Ms[];
		todayIndex: number;
		sums: DaySummary[];
		sleepBand: [number, number];
		feedBand: [number, number];
		diaperT: { wet: number; dirty: number };
		tummyT: number | null;
		selected: number | null;
	} = $props();
</script>

{#if type === 'sleep'}
	<DayChart
		title={t.overview.sleepChart.title}
		summary=""
		note={t.overview.sleepChart.note(sleepBand[0], sleepBand[1])}
		{days}
		{todayIndex}
		series={[
			{
				key: 'night',
				label: t.overview.sleepChart.night,
				color: 'var(--c-night)',
				values: sums.map((s) => s.nightSleepMs / HOUR)
			},
			{
				key: 'day',
				label: t.overview.sleepChart.day,
				color: 'var(--c-day)',
				values: sums.map((s) => s.daySleepMs / HOUR)
			}
		]}
		yFormat={(v) => `${v} h`}
		band={{
			from: sleepBand[0],
			to: sleepBand[1],
			label: `${sleepBand[0]}–${sleepBand[1]} h`
		}}
		detail={(i) =>
			t.overview.sleepChart.detail(
				duration(sums[i].sleepMs),
				duration(sums[i].nightSleepMs),
				duration(sums[i].daySleepMs)
			)}
		bind:selected
	/>
{:else if type === 'feed'}
	<DayChart
		title={t.overview.feedChart.title}
		summary=""
		note={t.overview.feedChart.note(feedBand[0], feedBand[1])}
		{days}
		{todayIndex}
		integer
		series={[
			{
				key: 'feeds',
				label: t.overview.feedChart.feeds,
				color: 'var(--feed)',
				values: sums.map((s) => s.feeds)
			}
		]}
		band={{ from: feedBand[0], to: feedBand[1], label: `${feedBand[0]}–${feedBand[1]}` }}
		detail={(i) => t.overview.feedChart.detail(sums[i].feeds, duration(sums[i].breastMs))}
		bind:selected
	/>
{:else if type === 'diaper'}
	<DayChart
		title={t.overview.diaperChart.title}
		summary=""
		note={diaperT.wet ? t.overview.diaperChart.note(diaperT.wet, diaperT.dirty) : undefined}
		{days}
		{todayIndex}
		mode="grouped"
		integer
		series={[
			{
				key: 'wet',
				label: t.diaper.wet,
				color: 'var(--c-wet)',
				values: sums.map((s) => s.wet)
			},
			{
				key: 'dirty',
				label: t.diaper.dirty,
				color: 'var(--c-dirty)',
				values: sums.map((s) => s.dirty)
			}
		]}
		refLine={diaperT.wet
			? { value: diaperT.wet, label: t.overview.diaperChart.minWet(diaperT.wet) }
			: undefined}
		detail={(i) => t.overview.diaperChart.detail(sums[i].wet, sums[i].dirty)}
		bind:selected
	/>
{:else}
	<DayChart
		title={t.overview.tummyChart.title}
		summary=""
		note={tummyT === null ? undefined : t.overview.tummyChart.note(tummyT)}
		{days}
		{todayIndex}
		series={[
			{
				key: 'tummy',
				label: t.overview.tummyChart.series,
				color: 'var(--tummy)',
				values: sums.map((s) => Math.round(s.tummyMs / MIN))
			}
		]}
		yFormat={(v) => `${v}′`}
		refLine={tummyT === null
			? undefined
			: { value: tummyT, label: t.overview.tummyChart.target(tummyT) }}
		detail={(i) => `${Math.round(sums[i].tummyMs / MIN)} min`}
		bind:selected
	/>
{/if}
