<script lang="ts">
	// ‹ Today, Thursday 10/29 ▾ › — shared day navigator for Home and Journal.
	// Changes `store.selectedDay`; the label opens a calendar. On another day a
	// "Today" button jumps back (the day is shared by Home and Journal on purpose).
	import { ChevronDown, ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { addDays, dayNavLabel, dayTitle, startOfDay } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import CalendarSheet from './CalendarSheet.svelte';

	const today = $derived(startOfDay(clock.now));
	const day = $derived(store.selectedDay);
	const isToday = $derived(day === today);
	let calendarOpen = $state(false);

	const go = (n: number) => (store.selectedDay = addDays(day, n));
	const label = $derived(dayNavLabel(day, today));
</script>

<div class="flex items-center gap-2">
	<button
		class="grid size-11 place-items-center rounded-full bg-card shadow-card"
		onclick={() => go(-1)}
		aria-label={t.journal.dateNav.previous}
	>
		<ChevronLeft size={20} />
	</button>
	<button
		class="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-card px-3 text-[15px] font-semibold shadow-card"
		onclick={() => (calendarOpen = true)}
		aria-label={t.journal.dateNav.pick(dayTitle(day, today))}
	>
		<span class="truncate">{label}</span>
		<ChevronDown size={16} class="shrink-0 text-muted" />
	</button>
	<button
		class="grid size-11 place-items-center rounded-full bg-card shadow-card disabled:opacity-40"
		disabled={isToday}
		onclick={() => go(1)}
		aria-label={t.journal.dateNav.next}
	>
		<ChevronRight size={20} />
	</button>
	{#if !isToday}
		<button
			class="h-11 shrink-0 rounded-full bg-card px-3.5 text-[14px] font-semibold shadow-card"
			onclick={() => (store.selectedDay = today)}>{t.journal.dateNav.today}</button
		>
	{/if}
</div>

{#if calendarOpen}
	<CalendarSheet
		open
		period="day"
		value={day}
		hasData={(d) => store.live.some((e) => e.start >= d && e.start < addDays(d, 1))}
		onselect={(d) => {
			store.selectedDay = d;
			calendarOpen = false;
		}}
		onclose={() => (calendarOpen = false)}
	/>
{/if}
