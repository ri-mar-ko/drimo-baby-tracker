<script lang="ts" module>
	export interface Series {
		key: string;
		label: string;
		color: string;
		values: (number | null)[];
	}
</script>

<script lang="ts">
	// One chart, one value per day: stacked or grouped columns, or a line.
	// Tap a day to select it (shared across charts via `selected`).
	import { dayLabel } from '#lib/format.ts';
	import { dayTick } from './dayTick.ts';

	let {
		title,
		summary,
		note,
		days,
		series,
		mode = 'stacked',
		yFormat = (v: number) => String(v),
		detail,
		band,
		refLine,
		integer = false,
		todayIndex,
		selected = $bindable(null),
		height = 168
	}: {
		title: string;
		summary: string;
		note?: string;
		days: number[];
		series: Series[];
		mode?: 'stacked' | 'grouped' | 'line';
		yFormat?: (v: number) => string;
		detail: (i: number) => string;
		band?: { from: number; to: number; label: string };
		refLine?: { value: number; label: string };
		/** Counts: skip fractional tick steps like 2.5. */
		integer?: boolean;
		todayIndex: number;
		selected?: number | null;
		height?: number;
	} = $props();

	const PAD = { top: 10, right: 6, bottom: 22, left: 34 };
	let width = $state(320);

	const n = $derived(days.length);
	const plotW = $derived(Math.max(10, width - PAD.left - PAD.right));
	const plotH = $derived(height - PAD.top - PAD.bottom);
	const slot = $derived(plotW / n);

	const dataMax = $derived(
		Math.max(
			...days.map((_, i) =>
				mode === 'stacked'
					? series.reduce((a, s) => a + (s.values[i] ?? 0), 0)
					: Math.max(...series.map((s) => s.values[i] ?? 0))
			),
			band?.to ?? 0,
			refLine?.value ?? 0
		)
	);

	// Clean ticks: ~4 steps from a 1/2/2.5/5 x 10^k ladder.
	const ticks = $derived.by(() => {
		// Nothing to show yet: whole steps, not quarters of one.
		const max = dataMax > 0 ? dataMax : 4;
		const raw = Math.max(max, 1) / 4;
		const pow = 10 ** Math.floor(Math.log10(raw));
		const ladder = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
		const step = Math.max(
			integer ? 1 : 0,
			ladder.map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow
		);
		const top = Math.ceil(Math.max(max, 1) / step) * step;
		return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
	});
	const yMax = $derived(ticks[ticks.length - 1]);
	const y = (v: number) => PAD.top + plotH - (v / yMax) * plotH;
	const cx = (i: number) => PAD.left + slot * i + slot / 2;

	/** Column with 4px rounded data-end, square at the baseline. */
	function column(x: number, top: number, w: number, bottom: number, round: boolean) {
		const h = bottom - top;
		if (h <= 0) return '';
		const r = round ? Math.min(4, w / 2, h) : 0;
		return `M${x},${bottom} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${bottom} Z`;
	}

	const GAP = 2;
	const colW = $derived(Math.min(24, slot * 0.62));
	const groupW = $derived(Math.min(12, (slot * 0.72 - GAP * (series.length - 1)) / series.length));

	const marks = $derived.by(() => {
		if (mode === 'line') return [];
		const out: { i: number; d: string; color: string }[] = [];
		days.forEach((_, i) => {
			if (mode === 'stacked') {
				let acc = 0;
				const lastIdx = series.findLastIndex((s) => (s.values[i] ?? 0) > 0);
				series.forEach((s, k) => {
					const v = s.values[i] ?? 0;
					if (v <= 0) return;
					const bottom = y(acc) - (acc > 0 ? GAP : 0);
					acc += v;
					out.push({
						i,
						color: s.color,
						d: column(cx(i) - colW / 2, y(acc), colW, bottom, k === lastIdx)
					});
				});
			} else {
				const total = groupW * series.length + GAP * (series.length - 1);
				series.forEach((s, k) => {
					const v = s.values[i] ?? 0;
					const x = cx(i) - total / 2 + k * (groupW + GAP);
					out.push({ i, color: s.color, d: column(x, y(v), groupW, y(0), true) });
				});
			}
		});
		return out;
	});

	const lines = $derived(
		mode !== 'line'
			? []
			: series.map((s) => ({
					s,
					points: s.values.map((v, i) => (v === null ? null : { i, x: cx(i), y: y(v) }))
				}))
	);
	function linePath(points: ({ x: number; y: number } | null)[]) {
		let d = '';
		let pen = false;
		for (const p of points) {
			if (!p) {
				pen = false;
				continue;
			}
			d += `${pen ? 'L' : 'M'}${p.x},${p.y} `;
			pen = true;
		}
		return d;
	}

	const dim = (i: number) =>
		selected !== null && selected !== i ? 0.3 : i === todayIndex ? 0.5 : 1;
</script>

<div class="rounded-[28px] bg-card p-4 shadow-card">
	<div class="flex items-baseline justify-between gap-3">
		<h3 class="text-[15px] font-semibold">{title}</h3>
		<span class="text-[15px] font-semibold">{summary}</span>
	</div>
	<p class="mt-0.5 min-h-[18px] text-xs text-muted">
		{#if selected !== null}
			<span class="font-medium text-ink capitalize">{dayLabel(days[selected])}:</span>
			{detail(selected)}
		{:else}
			{note ?? ''}
		{/if}
	</p>
	{#if series.length > 1}
		<div class="mt-2 flex gap-3 text-[11px] text-muted">
			{#each series as s (s.key)}
				<span class="flex items-center gap-1.5">
					<i class="size-2.5 rounded-[3px]" style:background={s.color}></i>{s.label}
				</span>
			{/each}
		</div>
	{/if}

	<div class="mt-2" bind:clientWidth={width}>
		<svg {width} {height} role="img" aria-label={title} class="block overflow-visible">
			{#if selected !== null}
				<rect
					x={PAD.left + slot * selected + 1}
					y={PAD.top - 6}
					width={Math.max(0, slot - 2)}
					height={plotH + 6}
					rx="8"
					fill="var(--card-2)"
				/>
			{/if}

			{#if band}
				<rect
					x={PAD.left}
					y={y(band.to)}
					width={plotW}
					height={y(band.from) - y(band.to)}
					fill="var(--card-2)"
					opacity="0.9"
				/>
				<text
					x={PAD.left + plotW}
					y={y(band.to) - 4}
					text-anchor="end"
					font-size="10"
					fill="var(--muted)">{band.label}</text
				>
			{/if}

			{#each ticks as tk (tk)}
				<line
					x1={PAD.left}
					x2={PAD.left + plotW}
					y1={y(tk)}
					y2={y(tk)}
					stroke="var(--line)"
					stroke-width="1"
				/>
				<text
					x={PAD.left - 6}
					y={y(tk)}
					text-anchor="end"
					dominant-baseline="central"
					font-size="10"
					fill="var(--muted)"
					class="tnum"
				>
					{yFormat(tk)}
				</text>
			{/each}

			{#if refLine}
				<line
					x1={PAD.left}
					x2={PAD.left + plotW}
					y1={y(refLine.value)}
					y2={y(refLine.value)}
					stroke="var(--muted)"
					stroke-width="1"
				/>
				<text
					x={PAD.left + plotW}
					y={y(refLine.value) - 4}
					text-anchor="end"
					font-size="10"
					fill="var(--muted)">{refLine.label}</text
				>
			{/if}

			{#each marks as m, k (k)}
				<path d={m.d} fill={m.color} opacity={dim(m.i)} />
			{/each}

			{#each lines as l (l.s.key)}
				<path
					d={linePath(l.points)}
					fill="none"
					stroke={l.s.color}
					stroke-width="2"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
				{#each l.points as p, pi (pi)}
					{#if p}
						<circle
							cx={p.x}
							cy={p.y}
							r="4.5"
							fill={l.s.color}
							stroke="var(--card)"
							stroke-width="2"
							opacity={dim(p.i)}
						/>
					{/if}
				{/each}
			{/each}

			{#each days as d, i (d)}
				<text
					x={cx(i)}
					y={height - 6}
					text-anchor="middle"
					font-size="10"
					fill={selected === i ? 'var(--ink)' : 'var(--muted)'}
					font-weight={selected === i ? 600 : 400}
					class="capitalize"
				>
					{dayTick(d, i, n, todayIndex)}
				</text>
				<!-- hit target: the whole day column -->
				<rect
					x={PAD.left + slot * i}
					y={PAD.top - 6}
					width={slot}
					height={plotH + PAD.bottom + 6}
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
