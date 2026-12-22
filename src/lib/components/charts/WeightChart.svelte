<script lang="ts">
	// A growth measure over time: 2px line, ringed dots, a faint area wash. `mini`
	// drops the axes for the overview widget. `reference` (the value of the p-th
	// WHO percentile at a time, or null) draws soft 3rd–97th percentile bands
	// behind, in place of the wash. Weight in grams by default; `unit="cm"` for
	// length and head (the value is still the point's `g`).
	import { dateFormatter, numberFormatter, t } from '#lib/i18n.ts';
	import { dayLabel } from '#lib/format.ts';

	let {
		points,
		height = 180,
		mini = false,
		selected = $bindable(null),
		reference,
		unit = 'g',
		label = t.charts.weight.label
	}: {
		points: { t: number; g: number }[];
		height?: number;
		mini?: boolean;
		selected?: number | null;
		reference?: (p: number, t: number) => number | null;
		unit?: 'g' | 'cm';
		/** What the chart shows, for screen readers. */
		label?: string;
	} = $props();

	const LINES = [3, 15, 50, 85, 97];
	const SAMPLES = 48;

	const t0 = $derived(points[0]?.t ?? 0);
	const t1 = $derived(Math.max(points.at(-1)?.t ?? 1, t0 + 86_400_000));
	// The percentile lines across the shown time, sampled evenly; null without a reference.
	const refs = $derived.by(() => {
		if (!reference || mini || points.length === 0) return null;
		const ts = Array.from({ length: SAMPLES + 1 }, (_, i) => t0 + ((t1 - t0) * i) / SAMPLES);
		const lines = LINES.map((p) => ({
			p,
			pts: ts.flatMap((t) => {
				const g = reference(p, t);
				return g === null ? [] : [{ t, g }];
			})
		}));
		return lines.every((l) => l.pts.length > 1) ? lines : null;
	});

	const PAD = $derived(
		mini
			? { top: 6, right: 6, bottom: 6, left: 6 }
			: { top: 18, right: refs ? 24 : 10, bottom: 24, left: 40 }
	);
	let width = $state(300);
	const plotW = $derived(Math.max(10, width - PAD.left - PAD.right));
	const plotH = $derived(height - PAD.top - PAD.bottom);

	// The y range holds the measurements and, when shown, the 3rd–97th band.
	const values = $derived([
		...points.map((p) => p.g),
		...(refs ? [refs[0], refs.at(-1)!].flatMap((l) => l.pts.map((q) => q.g)) : [])
	]);
	// Clean ticks around the data: 100 g to 2 kg, or 1 to 10 cm.
	const step = $derived.by(() => {
		const span = Math.max(...values) - Math.min(...values);
		if (unit === 'cm') return span > 30 ? 10 : span > 12 ? 5 : span > 5 ? 2 : 1;
		return span > 9000 ? 2000 : span > 4000 ? 1000 : span > 1500 ? 500 : span > 600 ? 250 : 100;
	});
	// Without bands: some air, then out to whole ticks. With bands: they frame the
	// chart themselves, so it hugs them and the ticks fall inside.
	const lo = $derived(Math.min(...values));
	const hi = $derived(Math.max(...values));
	const gMin = $derived(refs ? lo - (hi - lo) * 0.03 : Math.floor((lo - step / 2) / step) * step);
	const gMax = $derived(refs ? hi + (hi - lo) * 0.03 : Math.ceil((hi + step / 2) / step) * step);
	const ticks = $derived.by(() => {
		const out: number[] = [];
		for (let g = Math.ceil(gMin / step) * step; g <= gMax; g += step) out.push(g);
		return out;
	});

	const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * plotW;
	const y = (g: number) => PAD.top + plotH - ((g - gMin) / (gMax - gMin || 1)) * plotH;
	const path = (pts: { t: number; g: number }[]) =>
		pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t)},${y(p.g)}`).join(' ');
	// Closed shape between two lines, the lower one walked back.
	const band = (lo: { t: number; g: number }[], hi: { t: number; g: number }[]) =>
		`${path(hi)} ${lo
			.toReversed()
			.map((p) => `L${x(p.t)},${y(p.g)}`)
			.join(' ')} Z`;

	const line = $derived(path(points));
	const area = $derived(
		points.length
			? `${line} L${x(points.at(-1)!.t)},${PAD.top + plotH} L${x(points[0].t)},${PAD.top + plotH} Z`
			: ''
	);
	/** A measurement as the phone's language writes it: "3 450", "52,5". */
	const plain = numberFormatter({ maximumFractionDigits: 1 });
	const kgFmt = [0, 1, 2].map((d) =>
		numberFormatter({ minimumFractionDigits: d, maximumFractionDigits: d })
	);
	const kg = (g: number) => {
		if (unit === 'cm') return String(g);
		// whole kilograms, tenths (100 g steps) or hundredths (250 and 500 g)
		const d = step >= 1000 ? 0 : step < 250 ? 1 : 2;
		return kgFmt[d].format(Number((g / 1000).toFixed(d)));
	};
	const short = dateFormatter({ day: 'numeric', month: 'numeric' });
</script>

<div bind:clientWidth={width}>
	{#if points.length === 0}
		<div
			class="grid place-items-center rounded-2xl bg-card-2 text-xs text-muted"
			style:height="{height}px"
		>
			{t.charts.weight.empty}
		</div>
	{:else}
		<svg {width} {height} class="block overflow-visible" role="img" aria-label={label}>
			{#if refs}
				{@const [p3, p15, , p85, p97] = refs}
				<g aria-hidden="true">
					<path d={band(p3.pts, p97.pts)} fill="var(--card-2)" />
					<path d={band(p15.pts, p85.pts)} fill="var(--line)" opacity="0.7" />
					{#each refs as r (r.p)}
						<path
							d={path(r.pts)}
							fill="none"
							stroke="var(--muted)"
							stroke-width="1"
							opacity={r.p === 50 ? 0.55 : 0.25}
							stroke-dasharray={r.p === 50 ? '3 3' : undefined}
						/>
					{/each}
					{#each refs as r (r.p)}
						<text
							x={PAD.left + plotW + 4}
							y={y(r.pts.at(-1)!.g)}
							dominant-baseline="central"
							font-size="9"
							fill="var(--muted)"
							class="tnum">{t.charts.weight.percentile(r.p)}</text
						>
					{/each}
				</g>
			{/if}
			{#if !mini}
				{#each ticks as tk (tk)}
					<line
						x1={PAD.left}
						x2={PAD.left + plotW}
						y1={y(tk)}
						y2={y(tk)}
						stroke="var(--line)"
						stroke-width="1"
						opacity={refs ? 0.6 : 1}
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
						{kg(tk)}
					</text>
				{/each}
				<text x={PAD.left - 6} y={PAD.top - 9} text-anchor="end" font-size="10" fill="var(--muted)"
					>{unit === 'cm' ? 'cm' : 'kg'}</text
				>
				<text x={PAD.left} y={height - 6} font-size="10" fill="var(--muted)"
					>{short.format(t0)}</text
				>
				<text
					x={PAD.left + plotW}
					y={height - 6}
					text-anchor="end"
					font-size="10"
					fill="var(--muted)">{short.format(points.at(-1)!.t)}</text
				>
			{/if}

			{#if !refs}<path d={area} fill="var(--tummy)" opacity="0.12" />{/if}
			<path
				d={line}
				fill="none"
				stroke="var(--tummy)"
				stroke-width="2"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
			{#each points as p, i (p.t)}
				<circle
					cx={x(p.t)}
					cy={y(p.g)}
					r={selected === i ? 6 : mini && i < points.length - 1 ? 3 : 4.5}
					fill="var(--tummy)"
					stroke="var(--card)"
					stroke-width="2"
				/>
				{#if !mini}
					<!-- generous hit target -->
					<circle
						cx={x(p.t)}
						cy={y(p.g)}
						r="18"
						fill="transparent"
						class="cursor-pointer outline-none"
						role="button"
						tabindex="0"
						aria-label="{dayLabel(p.t)}: {plain.format(p.g)} {unit}"
						onclick={() => (selected = selected === i ? null : i)}
						onkeydown={(e) => e.key === 'Enter' && (selected = selected === i ? null : i)}
					/>
				{/if}
			{/each}
		</svg>
	{/if}
</div>
