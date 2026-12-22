<script lang="ts">
	import { dateFormatter } from '#lib/i18n.ts';
	import { MessageCircle } from '@lucide/svelte';
	import { time } from '#lib/format.ts';
	import { eventDetail, eventTitle, hasRange } from '#lib/eventText.ts';
	import { personColor } from '#lib/people.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { BabyEvent } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import Doodle from './ui/Doodle.svelte';

	let {
		event: e,
		now,
		showDate = false,
		who: showWho = true
	}: {
		event: BabyEvent;
		now: number;
		showDate?: boolean;
		/** The person's name next to their colour; off within a run of their entries. */
		who?: boolean;
	} = $props();
	const shortDate = dateFormatter({ day: 'numeric', month: 'numeric' });

	const tint: Partial<Record<BabyEvent['type'], string>> = {
		sleep: 'bg-sleep-soft',
		feed: 'bg-feed-soft',
		diaper: 'bg-diaper-soft',
		tummy: 'bg-tummy-soft'
	};
	const who = $derived(store.member(e.createdBy));
</script>

<button
	class="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left active:bg-card-2"
	onclick={() => (e.end === null ? ui.open(e.type) : ui.open(e.type, e))}
>
	<span
		class={['grid size-11 shrink-0 place-items-center rounded-2xl', tint[e.type] ?? 'bg-card-2']}
	>
		<Doodle name={e.type} size={32} />
	</span>
	<span class="min-w-0 flex-1">
		<span class="flex items-center gap-1.5 text-[15px] font-medium">
			{eventTitle(e)}
			{#if e.note && e.type !== 'note'}<MessageCircle size={13} class="text-muted" />{/if}
		</span>
		<span class="block truncate text-[13px] text-muted">{eventDetail(e, now)}</span>
	</span>
	<span class="text-right">
		<span class="tnum block text-sm font-medium">
			{#if showDate}<span class="text-muted">{shortDate.format(e.start)}</span>
			{/if}{time(e.start)}{#if hasRange(e) && e.end !== null}<span class="text-muted"
					>–{time(e.end)}</span
				>{/if}
		</span>
		{#if who}
			<span class="mt-0.5 flex items-center justify-end gap-1 text-[11px] leading-4 text-muted">
				{#if showWho}{who.name}{/if}
				<span class={['size-2.5 rounded-full', personColor(who.id)]} title={who.name}></span>
			</span>
		{/if}
	</span>
</button>
