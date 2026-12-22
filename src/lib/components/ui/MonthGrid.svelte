<script lang="ts">
	// One month as a grid, Monday first. Picks a day, the week containing it, or
	// the whole month, depending on `period`. Dots mark days with entries. Used
	// in the calendar sheet and inside the time editor's day picker.
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import {
		addDays,
		addMonths,
		dayLabel,
		monthLabel,
		startOfDay,
		startOfMonth,
		startOfWeek,
		weekdayShort
	} from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { periodRange, type Period } from '#lib/periods.ts';

	let {
		period = 'day',
		value,
		hasData,
		onselect
	}: {
		period?: Period;
		value: number;
		hasData?: (day: number) => boolean;
		onselect: (day: number) => void;
	} = $props();

	const today = startOfDay(Date.now());
	// svelte-ignore state_referenced_locally
	let month = $state(startOfMonth(value));
	const selected = $derived(periodRange(period, value));

	const weeks = $derived.by(() => {
		const m = new Date(month).getMonth();
		const out: number[][] = [];
		for (let w = startOfWeek(month); new Date(w).getMonth() === m || w < month; w = addDays(w, 7)) {
			out.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)));
		}
		return out;
	});

	const shift = (n: number) => (month = addMonths(month, n));
	const nextMonth = $derived(addMonths(month, 1));
	const inSel = (d: number) => d >= selected.from && d < selected.to;
	/** Monday to Sunday, short and capitalized: "Po" … "Ne", "Mon" … "Sun". */
	const weekdays = Array.from({ length: 7 }, (_, i) => {
		const name = weekdayShort(addDays(startOfWeek(today), i));
		return name.charAt(0).toUpperCase() + name.slice(1);
	});
	/** A day button for screen readers: "Today, …", ", with entries". */
	function dayAria(d: number) {
		const day = d === today ? t.format.todayIs(dayLabel(d)) : dayLabel(d);
		return hasData?.(d) ? t.ui.monthGrid.withEntries(day) : day;
	}
</script>

<div>
	<div class="mb-3 flex items-center justify-between">
		<span class="text-[17px] font-semibold capitalize">{monthLabel(month)}</span>
		<div class="flex gap-1">
			<button
				class="grid size-11 place-items-center rounded-full bg-card shadow-card"
				onclick={() => shift(-1)}
				aria-label={t.ui.monthGrid.previous}
			>
				<ChevronLeft size={18} />
			</button>
			<button
				class="grid size-11 place-items-center rounded-full bg-card shadow-card disabled:opacity-40"
				disabled={nextMonth > today}
				onclick={() => shift(1)}
				aria-label={t.ui.monthGrid.next}
			>
				<ChevronRight size={18} />
			</button>
		</div>
	</div>

	<div class="mb-1 grid grid-cols-7 text-center text-[11px] text-muted">
		{#each weekdays as d (d)}<span>{d}</span>{/each}
	</div>

	{#if period === 'month'}
		<button
			class={[
				'mb-2 h-12 w-full rounded-2xl text-[15px] font-semibold',
				inSel(month) ? 'bg-ink text-bg' : 'bg-card shadow-card'
			]}
			disabled={month > today}
			onclick={() => onselect(month)}
		>
			{t.ui.monthGrid.wholeMonth}
		</button>
	{/if}

	<div class="space-y-1">
		{#each weeks as week (week[0])}
			{@const weekSel = period === 'week' && inSel(week[0])}
			<div class={['grid grid-cols-7 rounded-full', weekSel && 'bg-ink text-bg']}>
				{#each week as d (d)}
					{@const out = new Date(d).getMonth() !== new Date(month).getMonth()}
					{@const daySel = period === 'day' && inSel(d)}
					<button
						class={[
							'mx-auto flex size-11 flex-col items-center justify-center rounded-full text-[15px] font-medium',
							out && 'opacity-30',
							d > today && 'text-muted opacity-40',
							daySel && 'bg-ink text-bg',
							d === today && !daySel && !weekSel && 'ring-2 ring-accent'
						]}
						disabled={d > today}
						aria-pressed={daySel}
						aria-current={d === today ? 'date' : undefined}
						aria-label={dayAria(d)}
						onclick={() => onselect(d)}
					>
						<span class="tnum leading-none">{new Date(d).getDate()}</span>
						<span
							class={[
								'mt-1 size-1 rounded-full',
								hasData?.(d) ? (daySel || weekSel ? 'bg-bg' : 'bg-accent') : 'bg-transparent'
							]}
						></span>
					</button>
				{/each}
			</div>
		{/each}
	</div>
</div>
