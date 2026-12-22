<script lang="ts">
	// When night sleep starts (bedtime) and ends (morning) across days. One
	// time axis running 18:00 → 10:00 so it does not break at midnight.
	import { t } from '#lib/i18n.ts';
	import { dayTick } from './dayTick.ts';

	let {
		points,
		todayIndex,
		settling = false
	}: {
		points: { day: number; bedtime: number | null; morning: number | null }[];
		todayIndex: number;
		/** The baby is in the first weeks, when a daily rhythm is only forming. */
		settling?: boolean;
	} = $props();

	const PAD = { top: 10, right: 8, bottom: 22, left: 40 };
	const H = 190;
	let width = $state(300);
	const plotW = $derived(Math.max(10, width - PAD.left - PAD.right));
	const plotH = H - PAD.top - PAD.bottom;
	// Minutes after 18:00: 0 = 18:00 … 960 = 10:00 next day. Top = evening.
	const MAX = 16 * 60;
	const y = (m: number) => PAD.top + (Math.min(MAX, Math.max(0, m)) / MAX) * plotH;
	const slot = $derived(plotW / Math.max(1, points.length));
	const x = (i: number) => PAD.left + slot * i + slot / 2;
	const ticks = [0, 240, 480, 720, 960];
	const label = (m: number) => `${String((18 + Math.floor(m / 60)) % 24).padStart(2, '0')}:00`;
	const fmt = (m: number) => {
		const total = (18 * 60 + Math.round(m)) % (24 * 60);
		return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
	};

	function path(key: 'bedtime' | 'morning') {
		let d = '';
		let pen = false;
		points.forEach((p, i) => {
			const v = p[key];
			if (v === null) {
				pen = false;
				return;
			}
			d += `${pen ? 'L' : 'M'}${x(i)},${y(v)} `;
			pen = true;
		});
		return d;
	}

	const avg = (key: 'bedtime' | 'morning') => {
		const vals = points.map((p) => p[key]).filter((v): v is number => v !== null);
		return vals.length ? fmt(vals.reduce((a, b) => a + b, 0) / vals.length) : '—';
	};
	const series = [
		{ key: 'bedtime', label: t.charts.regularity.bedtime, color: 'var(--c-night)' },
		{ key: 'morning', label: t.charts.regularity.morning, color: 'var(--accent)' }
	] as const;
</script>

<div class="rounded-[28px] bg-card p-4 shadow-card">
	<h3 class="text-[15px] font-semibold">{t.charts.regularity.title}</h3>
	<div class="mt-2 grid grid-cols-2 gap-2">
		{#each series as s (s.key)}
			<div class="rounded-2xl bg-card-2 p-3">
				<div class="tnum text-lg leading-tight font-semibold">
					{t.charts.regularity.average(avg(s.key))}
				</div>
				<div class="flex items-center gap-1.5 text-[11px] text-muted">
					<i class="size-2.5 rounded-full" style:background={s.color}></i>{s.label}
				</div>
			</div>
		{/each}
	</div>

	<div class="mt-3" bind:clientWidth={width}>
		<svg {width} height={H} class="block" role="img" aria-label={t.charts.regularity.aria}>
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
					class="tnum">{label(tk)}</text
				>
			{/each}
			{#each series as s (s.key)}
				<path
					d={path(s.key)}
					fill="none"
					stroke={s.color}
					stroke-width="2"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
				{#each points as p, i (p.day)}
					{@const v = p[s.key]}
					{#if v !== null}
						<circle
							cx={x(i)}
							cy={y(v)}
							r="4.5"
							fill={s.color}
							stroke="var(--card)"
							stroke-width="2"
							opacity={i === todayIndex ? 0.5 : 1}
						>
							<title>{fmt(v)}</title>
						</circle>
					{/if}
				{/each}
			{/each}
			{#each points as p, i (p.day)}
				<text
					x={x(i)}
					y={H - 6}
					text-anchor="middle"
					font-size="10"
					fill="var(--muted)"
					class="capitalize"
				>
					{dayTick(p.day, i, points.length, todayIndex)}
				</text>
			{/each}
		</svg>
	</div>
	{#if settling}
		<p class="mt-1 text-xs text-muted">
			{t.charts.regularity.note}
		</p>
	{/if}
</div>
