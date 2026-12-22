<script lang="ts">
	// Summary of the night ending on the selected day, with a zoomed chart of
	// the night window (sleep blocks, fell-asleep / woke-up labels).
	import { duration, firstFullHourAfter, time } from '#lib/format.ts';
	import type { NightCompare } from '#lib/guidance/usual.ts';
	import type { Night } from '#lib/sleepNight.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';

	let {
		night,
		extra = null,
		compare
	}: {
		night: Night;
		/** A sentence under the chart: the longest stretch over the last nights. */
		extra?: string | null;
		/** The night against the baby's own last week; null without enough nights. */
		compare: NightCompare | null;
	} = $props();

	const span = $derived(night.to - night.from);
	const awakeMs = $derived(
		night.sessions.slice(1).reduce((a, s, k) => a + Math.max(0, s.start - night.sessions[k].end), 0)
	);
	const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - night.from) / span) * 100));
	const hourMarks = $derived.by(() => {
		const out: number[] = [];
		for (let t = firstFullHourAfter(night.from); t < night.to; t += 2 * 3600_000) out.push(t);
		return out;
	});
	// No verdict on the day: the night next to the baby's own week, and the
	// common range for the age as plain information.
	const diff = $derived(compare ? compare.totalMs - compare.averageMs : 0);
	const versus = $derived(
		!compare
			? null
			: Math.abs(diff) < 15 * 60_000
				? t.charts.night.similar(compare.nights, duration(compare.averageMs))
				: (diff > 0 ? t.charts.night.more : t.charts.night.less)(
						duration(Math.abs(diff)),
						compare.nights,
						duration(compare.averageMs)
					)
	);
</script>

<div class="rounded-[28px] bg-card p-5 shadow-card">
	<h3 class="text-[15px] font-semibold">{t.charts.night.title}</h3>
	{#if night.sessions.length === 0}
		<p class="mt-2 text-sm text-muted">{t.charts.night.none}</p>
	{:else}
		{@const asleep = t.charts.night.fellAsleepAt(time(night.fellAsleep!))}
		<!-- three cells of the same width with a hairline between them. Each number
		     sizes itself to its cell, so "10 h 18 min" stays on one line at 360 px. -->
		<div class="mt-3 grid grid-cols-3 divide-x divide-ink/10 rounded-2xl bg-card-2">
			<div class="@container min-w-0 px-2.5 py-3 first:pl-3">
				<div
					class="tnum text-[length:clamp(13px,18cqi,18px)] leading-tight font-semibold tracking-tight whitespace-nowrap"
				>
					{duration(night.totalMs)}
				</div>
				<div class="mt-0.5 text-[11px] leading-tight text-muted">{t.charts.night.total}</div>
			</div>
			<div class="@container min-w-0 px-2.5 py-3 first:pl-3">
				<div
					class="tnum text-[length:clamp(13px,18cqi,18px)] leading-tight font-semibold tracking-tight whitespace-nowrap"
				>
					{time(night.fellAsleep!)}
				</div>
				<div class="mt-0.5 text-[11px] leading-tight text-muted">{t.charts.night.fellAsleep}</div>
			</div>
			<div class="@container min-w-0 px-2.5 py-3 first:pl-3">
				<div
					class="tnum text-[length:clamp(13px,18cqi,18px)] leading-tight font-semibold tracking-tight whitespace-nowrap"
				>
					{night.wakeUps}×
				</div>
				<div class="mt-0.5 text-[11px] leading-tight text-muted">{t.charts.night.wakeUps}</div>
				<!-- how long the baby was up between the sleeps: two wakings can be 20 minutes or two hours -->
				{#if awakeMs > 0}
					{@const a = t.charts.night.awake(duration(awakeMs))}
					<div class="tnum mt-0.5 text-[11px] leading-tight text-muted">
						{a.before}<b class="font-semibold text-ink">{a.bold}</b>{a.after}
					</div>
				{/if}
			</div>
		</div>

		<!-- zoomed night window -->
		<div class="relative mt-4 h-24 rounded-xl bg-card-2/60">
			{#each hourMarks as m (m)}
				<span class="absolute inset-y-0 w-px bg-line" style:left="{pct(m)}%"></span>
			{/each}
			{#each night.sessions as s (s.id)}
				{@const l = pct(s.start)}
				{@const event = store.live.find((e) => e.id === s.id)}
				<button
					class="absolute top-3 bottom-3 rounded-lg bg-[var(--c-night)]"
					style:left="{l}%"
					style:width="max(4px, calc({pct(s.end) - l}% - 2px))"
					aria-label="{time(s.start)}–{time(s.end)}, {duration(s.end - s.start)}"
					onclick={() => event && ui.open('sleep', event.end === null ? null : event)}
				></button>
			{/each}
		</div>
		<div class="tnum mt-1.5 flex justify-between text-[11px] text-muted">
			<span>{asleep.before}<b class="text-ink">{asleep.bold}</b>{asleep.after}</span>
			<span>{t.charts.night.longest(duration(night.longestMs))}</span>
			{#if night.wokeUp === null}
				<!-- the last sleep is still running: no wake-up time yet -->
				<span><b class="text-ink">{t.charts.night.stillAsleep}</b></span>
			{:else}
				{@const woke = t.charts.night.wokeUpAt(time(night.wokeUp))}
				<span>{woke.before}<b class="text-ink">{woke.bold}</b>{woke.after}</span>
			{/if}
		</div>
	{/if}
	{#if extra}<p class="mt-3 text-[14px] leading-snug">{extra}</p>{/if}
	{#if versus}<p class="mt-3 text-[14px] leading-snug">{versus}</p>{/if}
</div>
