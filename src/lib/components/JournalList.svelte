<script lang="ts">
	// The day's entries in time order. Default: morning first (reads like the
	// day); a toggle flips to newest first. The choice is remembered.
	import { ArrowDownUp } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { dayLabel, startOfDay } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { JOURNAL_FILTERS, matchesFilter } from '#lib/journalFilter.ts';
	import { personColor } from '#lib/people.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import EventRow from './EventRow.svelte';

	const KEY = 'drimo-journal-newest-first';
	let newestFirst = $state(localStorage.getItem(KEY) === '1');

	// Only this person's entries; offered once more than one person logs.
	let person = $state<string | null>(null);
	const people = $derived(store.members.filter((c) => c.role !== 'viewer'));
	// A person who left the family (or the chips gone) never keeps the list filtered.
	const who = $derived(people.length > 1 && people.some((p) => p.id === person) ? person : null);
	function showAll() {
		ui.journalFilter = null;
		person = null;
	}

	const now = $derived(clock.now);
	// eventsOn() is newest first.
	const events = $derived.by(() => {
		const list = store
			.eventsOn(store.selectedDay, now)
			.filter((e) => matchesFilter(e, ui.journalFilter))
			.filter((e) => who === null || e.createdBy === who);
		return newestFirst ? list : list.toReversed();
	});
	// What hides entries right now: the kind, the person, or both.
	const filterLabel = $derived(
		[
			JOURNAL_FILTERS.find((f) => f.value === ui.journalFilter)?.label,
			people.find((p) => p.id === who)?.name
		]
			.filter(Boolean)
			.join(' · ')
	);
	const isToday = $derived(store.selectedDay === startOfDay(now));
	const day = $derived.by(() => {
		const d = dayLabel(store.selectedDay);
		return d.charAt(0).toUpperCase() + d.slice(1);
	});

	function toggle() {
		newestFirst = !newestFirst;
		localStorage.setItem(KEY, newestFirst ? '1' : '0');
	}
</script>

<div class="rounded-[28px] bg-card p-2 shadow-card">
	<div class="flex items-center justify-between px-3 pt-1">
		<h3 class="text-[15px] font-semibold">{t.tabs.journal}</h3>
		<button
			class="relative -mr-1 flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] active:bg-card-2"
			onclick={toggle}
			aria-label={t.journal.list.order}
		>
			<ArrowDownUp size={14} />
			{newestFirst ? t.journal.list.newestFirst : t.journal.list.morningFirst}
		</button>
	</div>
	{#if people.length > 1}
		<div class="flex gap-1.5 px-2 pt-1 pb-1.5" role="group" aria-label={t.journal.list.loggedBy}>
			{#each [{ id: null, name: t.journal.list.everyone }, ...people] as p (p.id)}
				<button
					class={[
						// 36 px to see, 44 px to hit
						"relative flex h-9 min-w-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
						who === p.id ? 'bg-ink text-bg' : 'bg-card-2'
					]}
					aria-pressed={who === p.id}
					onclick={() => (person = p.id)}
				>
					{#if p.id}<span class={['size-2.5 rounded-full', personColor(p.id)]}></span>{/if}
					<span class="truncate">{p.name}</span>
				</button>
			{/each}
		</div>
	{/if}
	{#if events.length === 0}
		<div class="px-3 py-6 text-center">
			{#if filterLabel}
				<p class="text-[15px] font-medium">{t.journal.list.emptyFiltered(filterLabel, isToday)}</p>
				<button
					class="mt-2 h-11 rounded-full bg-card-2 px-5 text-sm font-semibold active:scale-95"
					onclick={showAll}>{t.journal.list.showAll}</button
				>
			{:else}
				<p class="text-[15px] font-medium">
					{isToday ? t.journal.list.emptyToday : t.journal.list.emptyDay(day)}
				</p>
				<p class="mt-1 text-sm text-muted">
					{isToday ? t.journal.list.hintToday : t.journal.list.hintPast}
				</p>
			{/if}
		</div>
	{:else}
		<ul>
			{#each events as e, i (e.id)}
				<!-- the name where the person changes, so a run of one parent's entries stays quiet -->
				<li>
					<EventRow event={e} {now} who={i === 0 || events[i - 1].createdBy !== e.createdBy} />
				</li>
			{/each}
		</ul>
	{/if}
</div>
