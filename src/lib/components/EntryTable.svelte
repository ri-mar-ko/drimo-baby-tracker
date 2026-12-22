<script lang="ts">
	// Compact table of all entries of one type ("all transactions" style).
	// Columns depend on the type; tap a row to edit it. Shut until asked for:
	// the stats above it are what the page is for, the list is long.
	import { ChevronDown, MessageCircle } from '@lucide/svelte';
	import { MIN, duration, spanMin, time } from '#lib/format.ts';
	import { dateFormatter, t } from '#lib/i18n.ts';
	import type { FocusType } from '#lib/periods.ts';
	import { segmentMin, tummyMs } from '#lib/stats.ts';
	import type { BabyEvent } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import Icon, { type IconName } from './ui/Icon.svelte';

	/** A cell of a row: text, or an icon with its name for a screen reader. */
	type Cell = string | { icon: IconName; label: string };

	let {
		type,
		entries,
		now,
		showDate = true
	}: { type: FocusType; entries: BabyEvent[]; now: number; showDate?: boolean } = $props();

	let open = $state(false);

	const dateFmt = dateFormatter({
		weekday: 'short',
		day: 'numeric',
		month: 'numeric'
	});
	const short = (ms: number) => dateFmt.format(ms).replace(/\s/g, ' ');

	interface Row {
		e: BabyEvent;
		cells: Cell[];
		running: boolean;
	}

	const columns = $derived.by(() => {
		const c = t.entryTable.columns;
		const date = showDate ? [c.date] : [];
		if (type === 'sleep') return [...date, c.fromTo, c.length];
		if (type === 'feed') return [...date, c.fromTo, c.sides, c.length];
		if (type === 'diaper') return [...date, c.time, c.kind, t.diaper.color];
		return [...date, c.fromTo, c.length];
	});

	const rows = $derived(
		entries.map((e): Row => {
			const end = e.end ?? now;
			const date = showDate ? [short(e.start)] : [];
			const running = e.end === null;
			const range = `${time(e.start)} – ${running ? t.entryTable.now : time(end)}`;
			if (e.type === 'sleep') {
				return { e, running, cells: [...date, range, duration(spanMin(e.start, end) * MIN)] };
			}
			if (e.type === 'feed') {
				const d = e.data;
				let sides: string;
				let len: string;
				let when = time(e.start);
				if (d.kind === 'breast') {
					// Four columns with the date: no spaces, or it wraps on a 360 px phone.
					when = showDate && !running ? `${time(e.start)}–${time(end)}` : range;
					const l = segmentMin(d.segments, 'L', now);
					const r = segmentMin(d.segments, 'R', now);
					// A side that was given shows even under a minute, as in the journal row.
					const has = (side: 'L' | 'R') => d.segments.some((x) => x.side === side);
					sides = [has('L') && `${t.feed.leftShort} ${l}`, has('R') && `${t.feed.rightShort} ${r}`]
						.filter(Boolean)
						.join(' · ');
					len = duration(segmentMin(d.segments, null, now) * MIN);
				} else if (d.kind === 'bottle') {
					sides = `${t.feed.bottle} ${d.ml} ml`;
					len = '—';
				} else {
					sides = `${t.feed.pump} ${d.ml} ml`;
					len = '—';
				}
				return { e, running, cells: [...date, when, sides, len] };
			}
			if (e.type === 'diaper') {
				const kind: IconName = e.data.wet && e.data.dirty ? 'both' : e.data.dirty ? 'dirty' : 'wet';
				const cells: Cell[] = [
					...date,
					time(e.start),
					{ icon: kind, label: t.diaper[kind] },
					e.data.color ? t.diaper.colors[e.data.color] : ''
				];
				return { e, running, cells };
			}
			const len = e.type === 'tummy' ? tummyMs(e, now) : spanMin(e.start, end) * MIN;
			return { e, running, cells: [...date, range, duration(len)] };
		})
	);

	// Right-align the last (numeric) column.
	const grid = $derived(
		showDate
			? columns.length === 4
				? type === 'feed'
					? 'grid-cols-[3.7rem_5.5rem_1fr_auto] gap-x-2'
					: 'grid-cols-[4.6rem_3.2rem_1fr_auto] gap-x-3'
				: 'grid-cols-[4.6rem_1fr_auto] gap-x-3'
			: columns.length === 3
				? type === 'feed'
					? 'grid-cols-[6.2rem_1fr_auto] gap-x-3'
					: 'grid-cols-[3.2rem_1fr_auto] gap-x-3'
				: 'grid-cols-[1fr_auto] gap-x-3'
	);
</script>

<div class="overflow-hidden rounded-[28px] bg-card shadow-card">
	<button
		class="flex min-h-[52px] w-full items-center gap-2 px-4 text-left active:bg-card-2"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<h3 class="flex-1 text-[15px] font-semibold">{t.entryTable.title}</h3>
		<span class="tnum text-[13px] text-muted">{entries.length}</span>
		<ChevronDown
			size={18}
			class={['shrink-0 text-muted transition-transform', open && 'rotate-180']}
		/>
	</button>

	{#if !open}
		<!-- shut -->
	{:else if entries.length === 0}
		<p class="px-4 pt-2 pb-6 text-center text-sm text-muted">{t.entryTable.empty}</p>
	{:else}
		<div
			class={['grid border-b border-line px-4 pt-1 pb-2 text-[11px] font-medium text-muted', grid]}
		>
			{#each columns as c, i (c)}<span class={i === columns.length - 1 ? 'text-right' : ''}
					>{c}</span
				>{/each}
		</div>
		<ul class="divide-y divide-line">
			{#each rows as row (row.e.id)}
				<li>
					<button
						class={['grid w-full items-center px-4 py-3 text-left text-sm active:bg-card-2', grid]}
						onclick={() => (row.running ? ui.open(row.e.type) : ui.open(row.e.type, row.e))}
					>
						{#each row.cells as cell, i (i)}
							<span
								class={[
									'tnum truncate',
									i === 0 && showDate && 'text-muted capitalize',
									i === row.cells.length - 1 && 'text-right font-semibold',
									row.running && i === row.cells.length - 1 && 'text-feed'
								]}
							>
								{#if typeof cell === 'string'}{cell}{:else}<Icon name={cell.icon} size={18} /><span
										class="sr-only">{cell.label}</span
									>{/if}{#if i === row.cells.length - 1 && row.e.note}<MessageCircle
										size={11}
										class="ml-1 inline text-muted"
									/>{/if}
							</span>
						{/each}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
