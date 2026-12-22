<script lang="ts">
	// 24-hour strip for one event type on one day. Bars for things with a
	// duration (sleep, breast sides, tummy time), dots for diapers.
	import { addDays, duration, time } from '#lib/format.ts';
	import { dayFraction, type FocusType } from '#lib/periods.ts';
	import { t } from '#lib/i18n.ts';
	import { isPump, type BabyEvent } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import Icon, { type IconName } from '../ui/Icon.svelte';

	let {
		type,
		day,
		events,
		now,
		nightStartHour,
		nightEndHour
	}: {
		type: FocusType;
		day: number;
		events: BabyEvent[];
		now: number;
		nightStartHour: number;
		nightEndHour: number;
	} = $props();

	// By the clock, so the strip matches its 0-24 axis also on a clock-change day.
	const pct = (ms: number) => dayFraction(day, ms) * 100;
	const dayEnd = $derived(addDays(day, 1));
	const nowPct = $derived(now >= day && now < dayEnd ? pct(now) : null);
	/** Only what happened on this day: the page hands over a week and more of history. */
	const onDay = (start: number, end: number) => start < dayEnd && (end > day || start >= day);

	interface Bar {
		id: string;
		left: number;
		width: number;
		color: string;
		label: string;
		event: BabyEvent;
		row: number;
	}

	const bars = $derived.by(() => {
		const out: Bar[] = [];
		for (const e of events) {
			// Pumping is not a feed.
			if (e.type !== type || isPump(e)) continue;
			const end = e.end ?? now;
			if (e.type === 'feed' && e.data.kind === 'breast') {
				for (const [k, s] of e.data.segments.entries()) {
					if (!onDay(s.start, s.end ?? now)) continue;
					const l = pct(s.start);
					out.push({
						id: `${e.id}-${k}`,
						left: l,
						width: Math.max(0, pct(s.end ?? now) - l),
						color:
							s.side === 'L' ? 'var(--feed)' : 'color-mix(in oklab, var(--feed) 55%, var(--card))',
						label: `${s.side === 'L' ? t.feed.leftShort : t.feed.rightShort} ${duration((s.end ?? now) - s.start)}`,
						event: e,
						row: s.side === 'L' ? 0 : 1
					});
				}
			} else if (e.type === 'diaper') {
				if (e.start < day || e.start >= dayEnd) continue;
				// The row icons are decoration: the dot itself says which kind it is.
				const kind = e.data.wet && e.data.dirty ? 'both' : e.data.dirty ? 'dirty' : 'wet';
				out.push({
					id: e.id,
					left: pct(e.start),
					width: 0,
					color: e.data.dirty ? 'var(--c-dirty)' : 'var(--c-wet)',
					label: `${t.diaper[kind]} ${time(e.start)}`,
					event: e,
					row: e.data.wet && e.data.dirty ? -1 : e.data.dirty ? 1 : 0
				});
			} else {
				if (!onDay(e.start, end)) continue;
				const l = pct(e.start);
				out.push({
					id: e.id,
					left: l,
					width: Math.max(0, pct(end) - l),
					color:
						type === 'sleep' ? 'var(--c-night)' : type === 'tummy' ? 'var(--tummy)' : 'var(--feed)',
					label: duration(end - e.start),
					event: e,
					row: 0
				});
			}
		}
		return out;
	});

	const twoRows = $derived(type === 'feed' || type === 'diaper');
	const rowLabels = $derived(type === 'feed' ? [t.feed.leftShort, t.feed.rightShort] : []);
	const rowIcons = $derived<IconName[]>(type === 'diaper' ? ['wet', 'dirty'] : []);
	const rowTop = (row: number) => (twoRows ? (row === 1 ? 54 : 14) : 14);
</script>

<div class="relative" style:height="{twoRows ? 100 : 72}px">
	<div class="absolute top-0 bottom-5 left-6 right-0">
		<!-- night shading + hour grid -->
		<div
			class="absolute inset-y-0 left-0 rounded-l-xl bg-card-2"
			style:width="{(nightEndHour / 24) * 100}%"
		></div>
		<div
			class="absolute inset-y-0 right-0 rounded-r-xl bg-card-2"
			style:width="{((24 - nightStartHour) / 24) * 100}%"
		></div>
		{#each [6, 12, 18] as h (h)}
			<div class="absolute inset-y-0 w-px bg-line" style:left="{(h / 24) * 100}%"></div>
		{/each}

		{#each bars as b (b.id)}
			{#if b.width > 0 || type !== 'diaper'}
				<button
					class={['absolute h-8 rounded-lg', b.event.end === null && 'animate-pulse']}
					style:left="{b.left}%"
					style:width="max(4px, {b.width}%)"
					style:top="{rowTop(b.row)}px"
					style:background={b.color}
					title={b.label}
					aria-label={b.label}
					onclick={() => ui.open(b.event.type, b.event.end === null ? null : b.event)}
				></button>
			{:else}
				{#each b.row === -1 ? [0, 1] : [b.row] as r (r)}
					<button
						class="absolute size-4 -translate-x-1/2 rounded-full ring-2 ring-card"
						style:left="{b.left}%"
						style:top="{rowTop(r) + 8}px"
						style:background={r === 1 ? 'var(--c-dirty)' : 'var(--c-wet)'}
						aria-label={b.label}
						onclick={() => ui.open('diaper', b.event)}
					></button>
				{/each}
			{/if}
		{/each}

		{#if nowPct !== null}
			<div
				class="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-ink"
				style:left="{nowPct}%"
			></div>
		{/if}
	</div>

	{#each rowLabels as l, r (l)}
		<span class="absolute left-0 w-5 text-center text-xs text-muted" style:top="{rowTop(r) + 7}px"
			>{l}</span
		>
	{/each}
	{#each rowIcons as name, r (name)}
		<span class="absolute left-0 flex w-5 justify-center text-muted" style:top="{rowTop(r) + 8}px"
			><Icon {name} size={15} /></span
		>
	{/each}

	<div class="tnum absolute right-0 bottom-0 left-6 flex justify-between text-[10px] text-muted">
		{#each [0, 6, 12, 18, 24] as h (h)}<span class="w-0 text-center">{h}</span>{/each}
	</div>
</div>
