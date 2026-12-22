<script lang="ts">
	// One vertical 24-hour strip per day (midnight at the top). Shows when the
	// baby sleeps and whether sleep is consolidating into the night.
	import { dayLabel } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { dayTick } from './dayTick.ts';
	import { dayFraction } from '#lib/periods.ts';
	import type { BabyEvent } from '#lib/types.ts';

	let {
		days,
		sleepsOn,
		now,
		todayIndex,
		nightStartHour,
		nightEndHour,
		detail,
		selected = $bindable(null)
	}: {
		days: number[];
		sleepsOn: (day: number) => BabyEvent[];
		now: number;
		todayIndex: number;
		nightStartHour: number;
		nightEndHour: number;
		detail: (i: number) => string;
		selected?: number | null;
	} = $props();

	const PAD = { top: 6, right: 4, bottom: 22, left: 26 };
	const H = 260;
	let width = $state(320);
	const plotW = $derived(Math.max(10, width - PAD.left - PAD.right));
	const plotH = H - PAD.top - PAD.bottom;
	const slot = $derived(plotW / days.length);
	const stripW = $derived(Math.max(1, Math.min(28, slot - (days.length > 14 ? 2 : 4))));
	// By the clock, so every strip lines up with the hour axis, also on the
	// 23 h and 25 h days of a clock change.
	const yAt = (ms: number, day: number) => PAD.top + dayFraction(day, ms) * plotH;
	const yHour = (h: number) => PAD.top + (h / 24) * plotH;
	const x = (i: number) => PAD.left + slot * i + (slot - stripW) / 2;
	const dim = (i: number) => (selected !== null && selected !== i ? 0.3 : 1);
</script>

<div class="rounded-[28px] bg-card p-4 shadow-card">
	<h3 class="text-[15px] font-semibold">{t.charts.sleepPattern.title}</h3>
	<p class="mt-0.5 min-h-[18px] text-xs text-muted">
		{#if selected !== null}
			<span class="font-medium text-ink capitalize">{dayLabel(days[selected])}:</span>
			{detail(selected)}
		{:else}
			{t.charts.sleepPattern.note}
		{/if}
	</p>
	<div class="mt-3" bind:clientWidth={width}>
		<svg {width} height={H} role="img" aria-label={t.charts.sleepPattern.title} class="block">
			{#each [0, 6, 12, 18, 24] as h (h)}
				<line
					x1={PAD.left}
					x2={PAD.left + plotW}
					y1={yHour(h)}
					y2={yHour(h)}
					stroke="var(--line)"
					stroke-width="1"
				/>
				<text
					x={PAD.left - 6}
					y={yHour(h)}
					text-anchor="end"
					dominant-baseline="central"
					font-size="10"
					fill="var(--muted)"
					class="tnum"
				>
					{h} h
				</text>
			{/each}

			{#each days as d, i (d)}
				<g opacity={dim(i)}>
					<!-- strip background: day vs night -->
					<rect x={x(i)} y={PAD.top} width={stripW} height={plotH} rx="6" fill="var(--bg)" />
					<rect
						x={x(i)}
						y={PAD.top}
						width={stripW}
						height={yHour(nightEndHour) - PAD.top}
						rx="6"
						fill="var(--card-2)"
					/>
					<rect
						x={x(i)}
						y={yHour(nightStartHour)}
						width={stripW}
						height={yHour(24) - yHour(nightStartHour)}
						rx="6"
						fill="var(--card-2)"
					/>
					{#each sleepsOn(d) as s (s.id)}
						{@const top = yAt(s.start, d)}
						{@const bottom = yAt(s.end ?? now, d)}
						{#if bottom - top > 0.5}
							<!-- 1px inset on each end keeps a surface gap between back-to-back sleeps -->
							<rect
								x={x(i)}
								y={top + 1}
								width={stripW}
								height={Math.max(1.5, bottom - top - 2)}
								rx={Math.min(4, (bottom - top) / 2)}
								fill="var(--c-night)"
							/>
						{/if}
					{/each}
					{#if i === todayIndex}
						<line
							x1={x(i) - 3}
							x2={x(i) + stripW + 3}
							y1={yAt(now, d)}
							y2={yAt(now, d)}
							stroke="var(--ink)"
							stroke-width="2"
							stroke-linecap="round"
						/>
					{/if}
				</g>
				<text
					x={x(i) + stripW / 2}
					y={H - 6}
					text-anchor="middle"
					font-size="10"
					fill={selected === i ? 'var(--ink)' : 'var(--muted)'}
					font-weight={selected === i ? 600 : 400}
					class="capitalize"
				>
					{dayTick(d, i, days.length, todayIndex)}
				</text>
				<rect
					x={PAD.left + slot * i}
					y="0"
					width={slot}
					height={H}
					fill="transparent"
					class="cursor-pointer outline-none"
					role="button"
					tabindex="0"
					aria-label="{dayLabel(d)}: {detail(i)}"
					onclick={() => (selected = selected === i ? null : i)}
					onkeydown={(e) =>
						(e.key === 'Enter' || e.key === ' ') && (selected = selected === i ? null : i)}
				/>
			{/each}
		</svg>
	</div>
</div>
