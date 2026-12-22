<script lang="ts">
	// The period picker: day / week / month, and under it the period shown with a
	// step back and forward on either side. A tap on the period opens the calendar.
	import { ChevronDown, ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { t } from '#lib/i18n.ts';
	import { periodLabel, periods, shiftPeriod, type Period } from '#lib/periods.ts';
	import type { Ms } from '#lib/types.ts';
	import Segmented from '#lib/components/ui/Segmented.svelte';

	let {
		period,
		anchor,
		canNext,
		go,
		oncalendar
	}: {
		period: Period;
		anchor: Ms;
		canNext: boolean;
		go: (p: Period, a: Ms) => void;
		oncalendar: () => void;
	} = $props();
</script>

<Segmented bind:value={() => period, (p) => go(p, anchor)} options={periods} />

<!-- period navigator -->
<div class="flex items-center gap-2">
	<button
		class="grid size-11 place-items-center rounded-full bg-card shadow-card"
		onclick={() => go(period, shiftPeriod(period, anchor, -1))}
		aria-label={t.overview.prevPeriod}
	>
		<ChevronLeft size={20} />
	</button>
	<button
		class="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-card text-[15px] font-semibold shadow-card"
		onclick={oncalendar}
	>
		<span class="first-letter:uppercase">{periodLabel(period, anchor)}</span>
		<ChevronDown size={16} class="text-muted" />
	</button>
	<button
		class="grid size-11 place-items-center rounded-full bg-card shadow-card disabled:opacity-40"
		disabled={!canNext}
		onclick={() => go(period, shiftPeriod(period, anchor, 1))}
		aria-label={t.overview.nextPeriod}
	>
		<ChevronRight size={20} />
	</button>
</div>
