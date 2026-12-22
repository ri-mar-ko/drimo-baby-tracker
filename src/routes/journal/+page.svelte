<script lang="ts">
	// Journal: the chronological record of one day. Swipe for the next/previous day.
	// The round button next to the date filters it to one kind of entry.
	import { ListFilter } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { addDays, startOfDay } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { JOURNAL_FILTERS } from '#lib/journalFilter.ts';
	import { store } from '#lib/store.svelte.ts';
	import { swipe } from '#lib/swipe.ts';
	import DateNav from '#lib/components/DateNav.svelte';
	import JournalList from '#lib/components/JournalList.svelte';
	import Doodle from '#lib/components/ui/Doodle.svelte';
	import { ui } from '#lib/ui.svelte.ts';

	const isToday = $derived(store.selectedDay === startOfDay(clock.now));
	// While a filter is on, the chips stay visible so it's never forgotten.
	let chipsOpen = $state(false);
	const showChips = $derived(chipsOpen || ui.journalFilter !== null);
</script>

<div
	{@attach swipe({
		next: () => (store.selectedDay = addDays(store.selectedDay, 1)),
		prev: () => (store.selectedDay = addDays(store.selectedDay, -1)),
		canNext: () => !isToday
	})}
>
	<!-- the filter sits by the title, so the whole date fits in the day row at 360 px -->
	<header class="mb-4 flex items-center justify-between gap-2 pt-2">
		<h1 class="text-[34px] leading-tight font-semibold tracking-tight">{t.tabs.journal}</h1>
		<button
			class={[
				'grid size-11 shrink-0 place-items-center rounded-full shadow-card',
				ui.journalFilter ? 'bg-ink text-bg' : 'bg-card'
			]}
			onclick={() => {
				// With a filter on, the button only clears it.
				if (ui.journalFilter) {
					ui.journalFilter = null;
					chipsOpen = false;
				} else chipsOpen = !chipsOpen;
			}}
			aria-label={ui.journalFilter ? t.pages.journal.clearFilter : t.pages.journal.filter}
			aria-expanded={showChips}
		>
			<ListFilter size={19} />
		</button>
	</header>

	<div class="space-y-3">
		<DateNav />
		{#if showChips}
			<div class="flex gap-1.5" role="group" aria-label={t.pages.journal.showOnly}>
				{#each JOURNAL_FILTERS as f (f.value)}
					{@const on = ui.journalFilter === f.value}
					<button
						class={[
							'flex h-15 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] leading-tight font-medium shadow-card',
							on ? 'bg-ink text-bg' : 'bg-card'
						]}
						aria-pressed={on}
						onclick={() => (ui.journalFilter = on ? null : f.value)}
					>
						<Doodle name={f.icon} size={22} />
						<span class="max-w-full truncate px-1">{f.label}</span>
					</button>
				{/each}
			</div>
		{/if}
		<JournalList />
	</div>
	<p class="mt-3 px-2 text-center text-xs text-muted">{t.pages.journal.swipeTip}</p>
</div>
