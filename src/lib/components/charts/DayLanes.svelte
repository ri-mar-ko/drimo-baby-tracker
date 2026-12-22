<script lang="ts">
	// The whole day at a glance on a shared 0–24 h axis that uses the full card
	// width, under the day's three key numbers. One tall lane for sleep (night
	// darker than naps) with feeds on top of it (left breast solid, right
	// lighter), and a thin lane of diaper dots coloured by contents. Tummy time
	// has its own widget below.
	import { addDays, duration, time } from '#lib/format.ts';
	import { feedSessions } from '#lib/guidance/feedSessions.ts';
	import { isFeed, type BabyEvent } from '#lib/types.ts';
	import { resolve } from '$app/paths';
	import { dayFraction, focusQuery, slugFor, type FocusType } from '#lib/periods.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { t } from '#lib/i18n.ts';
	import Doodle from '../ui/Doodle.svelte';

	let {
		day,
		events,
		now,
		nightStartHour,
		nightEndHour
	}: {
		day: number;
		events: BabyEvent[];
		now: number;
		nightStartHour: number;
		nightEndHour: number;
	} = $props();

	// Clock position within the day, right on the clock-change days too.
	const pct = (ms: number) => dayFraction(day, ms) * 100;
	const nowPct = $derived(now >= day && now < addDays(day, 1) ? pct(now) : null);
	const of = <T extends BabyEvent['type']>(type: T) =>
		events.filter((e): e is Extract<BabyEvent, { type: T }> => e.type === type);

	const sleeps = $derived(of('sleep'));
	// Pumping is not a feed: it isn't drawn or counted here.
	const feeds = $derived(events.filter(isFeed));
	const diapers = $derived(of('diaper').filter((d) => d.start >= day));

	const totals = $derived.by(() => {
		const end = Math.min(now, addDays(day, 1));
		const clip = (s: number, e: number) => Math.max(0, Math.min(e, end) - Math.max(s, day));
		return {
			sleep: sleeps.reduce((a, s) => a + clip(s.start, s.end ?? now), 0),
			// a top-up within an hour counts with its feed, as in the stats
			feeds: feedSessions(feeds.filter((f) => f.start >= day)).length,
			diapers: diapers.length
		};
	});

	const open = (e: BabyEvent) => ui.open(e.type, e.end === null ? null : e);
	const hours = Array.from({ length: 25 }, (_, h) => h);
	const diaperColor = (d: Extract<BabyEvent, { type: 'diaper' }>) =>
		d.data.wet && d.data.dirty
			? 'linear-gradient(90deg, var(--c-wet) 50%, var(--c-dirty) 50%)'
			: d.data.dirty
				? 'var(--c-dirty)'
				: 'var(--c-wet)';
	const href = (type: FocusType) =>
		resolve('/overview/[type]', { type: slugFor(type) }) + focusQuery('day', day);
	/** A sleep that starts in the night hours is drawn darker than a nap. */
	const isNight = (ms: number) => {
		const h = new Date(ms).getHours();
		return h >= nightStartHour || h < nightEndHour;
	};
</script>

<div class="rounded-[28px] bg-card p-4 shadow-card">
	<!-- the day in numbers; the icons double as the legend. Each opens its
	     Overview, also while a live card covers that row below. -->
	<div class="grid grid-cols-[auto_auto_auto] justify-between gap-1 text-center">
		{#each [{ type: 'sleep', value: duration(totals.sleep), label: t.charts.dayLanes.sleep }, { type: 'feed', value: `${totals.feeds}×`, label: t.charts.dayLanes.feeds }, { type: 'diaper', value: String(totals.diapers), label: t.charts.dayLanes.diapers }] as const as c (c.type)}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved path + query string -->
			<a
				href={href(c.type)}
				class="-my-1 flex min-w-0 items-center justify-center gap-2 rounded-2xl py-1 active:bg-card-2"
			>
				<Doodle name={c.type} size={26} />
				<div class="flex flex-col items-start">
					<span class="tnum text-[16px] leading-tight font-semibold whitespace-nowrap"
						>{c.value}</span
					>
					<span class="text-[11px] leading-tight text-muted">{c.label}</span>
				</div>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/each}
	</div>

	<!-- the now tag straddles the top edge, so this is about the card padding -->
	<div class="relative mt-7">
		<!-- background: night shading, hourly grid (stronger every 3 h) -->
		<div class="pointer-events-none absolute inset-0">
			<div
				class="absolute inset-y-0 left-0 rounded-l-lg bg-card-2"
				style:width="{(nightEndHour / 24) * 100}%"
			></div>
			<div
				class="absolute inset-y-0 right-0 rounded-r-lg bg-card-2"
				style:width="{((24 - nightStartHour) / 24) * 100}%"
			></div>
			{#each hours.slice(1, 24) as h (h)}
				<span
					class={['absolute inset-y-0 w-px', h % 3 === 0 ? 'bg-line' : 'bg-line/40']}
					style:left="{(h / 24) * 100}%"
				></span>
			{/each}
		</div>

		<div class="relative py-1">
			<!-- sleep blocks, with feeds drawn over them -->
			<div class="relative h-11">
				{#each sleeps as s (s.id)}
					{@const l = pct(s.start)}
					<button
						class={['absolute inset-y-0.5 rounded-md', s.end === null && 'animate-pulse']}
						style:left="{l}%"
						style:width="max(4px, calc({pct(s.end ?? now) - l}% - 1px))"
						style:background={isNight(s.start) ? 'var(--c-night)' : 'var(--c-day)'}
						aria-label={t.charts.dayLanes.sleepAria(
							time(s.start),
							duration((s.end ?? now) - s.start)
						)}
						onclick={() => open(s)}
					></button>
				{/each}
				{#each feeds as f (f.id)}
					{#if f.data.kind === 'breast'}
						{#each f.data.segments as seg, k (k)}
							{@const l = pct(seg.start)}
							<button
								class="absolute inset-y-2.5 rounded-[5px] ring-1 ring-card"
								style:left="{l}%"
								style:width="max(5px, {pct(seg.end ?? now) - l}%)"
								style:background={seg.side === 'L'
									? 'var(--c-feed)'
									: 'color-mix(in oklab, var(--c-feed) 45%, var(--card))'}
								style:box-shadow={seg.side === 'R' ? 'inset 0 0 0 1.5px var(--c-feed)' : undefined}
								aria-label={(seg.side === 'L'
									? t.charts.dayLanes.leftAria
									: t.charts.dayLanes.rightAria)(time(seg.start))}
								onclick={() => open(f)}
							></button>
						{/each}
					{:else}
						<!-- a 14 px dot with a 44 px round hit area -->
						<button
							class="absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
							style:left="{pct(f.start)}%"
							aria-label={t.charts.dayLanes.bottleAria(time(f.start))}
							onclick={() => open(f)}
							><span class="size-3.5 rounded-full bg-[var(--c-feed)] ring-2 ring-card"
							></span></button
						>
					{/if}
				{/each}
			</div>

			<!-- diaper changes: one dot each, colour = contents -->
			<div class="relative mt-1 h-5">
				{#each diapers as d (d.id)}
					<button
						class="absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
						style:left="{pct(d.start)}%"
						aria-label={(d.data.wet && d.data.dirty
							? t.charts.dayLanes.bothAria
							: d.data.dirty
								? t.charts.dayLanes.dirtyAria
								: t.charts.dayLanes.wetAria)(time(d.start))}
						onclick={() => open(d)}
						><span class="size-3.5 rounded-full ring-2 ring-card" style:background={diaperColor(d)}
						></span></button
					>
				{/each}
			</div>
		</div>

		{#if events.length === 0}
			<!-- nothing logged: say so over the empty lanes, above the now line -->
			<p
				class="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center text-xs text-muted"
			>
				<span class="rounded-full bg-card px-2.5 py-1"
					>{nowPct !== null ? t.charts.dayLanes.emptyToday : t.charts.dayLanes.emptyDay}</span
				>
			</p>
		{/if}
		{#if nowPct !== null}
			<!-- now line with a small time tag on the chart's top edge -->
			<div
				class="pointer-events-none absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-ink"
				style:left="{nowPct}%"
			>
				<span
					class="tnum absolute top-0 left-1/2 -translate-1/2 rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-bg"
				>
					{time(now)}
				</span>
			</div>
		{/if}
	</div>

	<!-- hour labels every 3 h -->
	<div class="tnum relative mt-1.5 h-3 text-[10px] font-medium text-ink/70">
		{#each hours.filter((h) => h % 3 === 0) as h (h)}
			<span
				class={['absolute', h === 0 ? 'left-0' : h === 24 ? 'right-0' : '-translate-x-1/2']}
				style:left={h === 0 || h === 24 ? undefined : `${(h / 24) * 100}%`}
			>
				{h}
			</span>
		{/each}
	</div>
</div>
