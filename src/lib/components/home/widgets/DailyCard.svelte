<script lang="ts">
	// The Daily list of Home: a row per daily item with a one-tap button that logs
	// it, a check mark once it is given; the card itself opens the list (DailySheet).
	// While arranging it is a plain card, to hide Daily or bring it back.
	import { VITAMIN_D, dailyEntry, type DailyRow } from '#lib/daily.ts';
	import { time } from '#lib/format.ts';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';
	import { longPress } from '#lib/longPress.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { Check, ChevronRight, Plus } from '@lucide/svelte';
	import Doodle from '../../ui/Doodle.svelte';
	import Widget from '../Widget.svelte';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let {
		card,
		home,
		daily,
		onopen
	}: {
		card: CardBase;
		home: HomeDay;
		/** The rows of the day shown (dailyRows). */
		daily: DailyRow[];
		/** Opens the list of daily items. */
		onopen: () => void;
	} = $props();

	const def = $derived(card.def);
	const dailyDone = $derived(daily.filter((r) => r.done).length);
	/** One tap on Home: the item is logged now (on the day shown), with undo. */
	function logDaily(r: DailyRow) {
		if (!home.firstTap(`daily:${r.id}`, Date.now())) return;
		tick();
		store.add(dailyEntry(r, ui.newTime()));
	}
	/** The check mark opens the entry: another time, or delete. Not on a double tap of the +. */
	function openDailyEntry(r: DailyRow) {
		if (r.done && home.firstTap(`daily:${r.id}`, Date.now())) ui.open(r.done.type, r.done);
	}
</script>

{#if card.editing}
	<!-- arranging: the plain card, to hide Daily or bring it back -->
	<Widget
		{...card}
		def={{ ...def, kind: 'action' }}
		value={daily.length ? t.widgets.daily.doneOf(dailyDone, daily.length) : t.widgets.daily.add}
		sub={daily.map((r) => r.name).join(', ') || t.widgets.daily.ownItem}
	/>
{:else}
	<!-- a row per daily item: the round + logs it with one tap and turns into
	     a check mark with the time; the card itself opens the list -->
	<div class="relative rounded-[24px] bg-card p-2 shadow-card">
		{#if store.canLog}
			<button
				class="absolute inset-0 rounded-[24px] transition-colors active:bg-card-2"
				aria-label={t.widgets.daily.open}
				onclick={onopen}
				{@attach longPress(card.onedit)}
			></button>
		{/if}
		<div class="pointer-events-none relative">
			<div class="flex items-center gap-1 px-2.5 pt-1.5 pb-1">
				<h3 class="min-w-0 flex-1 text-[14px] leading-[18px] font-semibold">{def.title}</h3>
				{#if daily.length}
					<span class="tnum text-[13px] text-muted"
						>{t.widgets.daily.doneOf(dailyDone, daily.length)}</span
					>
				{/if}
				{#if store.canLog}<ChevronRight size={16} class="shrink-0 text-muted" />{/if}
			</div>
			<ul>
				{#each daily as r (r.id)}
					{@const at = r.done ? time(r.done.start) : ''}
					<li class="flex min-h-[56px] items-center gap-3 px-2 py-1.5">
						<span
							class={[
								'grid size-10 shrink-0 place-items-center rounded-[12px]',
								r.id === VITAMIN_D ? def.tint : 'bg-card-2'
							]}><Doodle name={r.id === VITAMIN_D ? 'vitaminD' : 'medicine'} size={30} /></span
						>
						<span class="min-w-0 flex-1">
							<span class="block truncate text-[16px] leading-[20px] font-semibold"
								>{r.name}{#if r.dose}<span class="font-normal text-muted">&nbsp;· {r.dose}</span
									>{/if}</span
							>
							<span
								class={[
									'tnum block truncate text-[13px] leading-[17px]',
									r.done ? 'text-ink/75' : 'text-muted'
								]}
								>{r.done
									? t.widgets.daily.givenAt(at)
									: home.isToday
										? t.widgets.daily.notYet
										: t.widgets.noEntry}</span
							>
						</span>
						{#if r.done && store.canLog}
							<button
								class="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg active:scale-95"
								aria-label={t.widgets.daily.edit(r.name, at)}
								onclick={() => openDailyEntry(r)}
							>
								<Check size={20} strokeWidth={2.8} />
							</button>
						{:else if r.done}
							<span class="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg"
								><Check size={20} strokeWidth={2.8} /></span
							>
						{:else if store.canLog}
							<button
								class="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink active:scale-95"
								aria-label={t.widgets.daily.logNow(r.name)}
								onclick={() => logDaily(r)}
							>
								<Plus size={22} strokeWidth={2.6} />
							</button>
						{/if}
					</li>
				{:else}
					<!-- no item yet: the whole card opens the list to add one -->
					<li class="flex min-h-[56px] items-center gap-3 px-2 py-1.5">
						<span class="min-w-0 flex-1 text-[15px] leading-[20px] text-muted"
							>{t.home.daily.addOwn}</span
						>
						<span
							class="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"
							><Plus size={22} strokeWidth={2.6} /></span
						>
					</li>
				{/each}
			</ul>
		</div>
	</div>
{/if}
