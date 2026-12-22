<script lang="ts">
	// The Other list of Home: the rest of the day shown (medicine, vitamin D, bath,
	// temperature, notes, visits, pumping) as rows, each a tap away from its entry.
	// While arranging it is a plain card, so Other can be hidden or brought back.
	import type { DailyRow } from '#lib/daily.ts';
	import { eventDetail } from '#lib/eventText.ts';
	import { time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import Doodle from '../../ui/Doodle.svelte';
	import Widget from '../Widget.svelte';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let {
		card,
		home,
		daily,
		dailyOn
	}: {
		card: CardBase;
		home: HomeDay;
		/** The rows of Daily on the day shown (dailyRows). */
		daily: DailyRow[];
		/** Daily is on this phone's Home. */
		dailyOn: boolean;
	} = $props();

	const otherTypes = new Set(['medicine', 'bath', 'temp', 'note', 'visit', 'vitaminD']);
	// An entry that ticks a row of Daily off is shown there, not here a second
	// time; on a phone that hides Daily they are all rows here.
	const tickedOff = $derived(new Set(daily.map((r) => r.done?.id)));
	const others = $derived(
		store.live.filter(
			(e) =>
				(otherTypes.has(e.type) || (e.type === 'feed' && e.data.kind === 'pump')) &&
				!(dailyOn && tickedOff.has(e.id)) &&
				home.inDay(e.start)
		)
	);
	const otherLabel = (e: (typeof others)[number]) =>
		e.type === 'feed' ? t.feed.pump : e.type === 'medicine' ? e.data.name : t.types[e.type];
</script>

{#if card.editing}
	<!-- arranging: the plain card, so Other can be hidden or brought back -->
	<Widget
		{...card}
		def={{ ...card.def, kind: 'action' }}
		ongrab={undefined}
		value={others.length ? `${others.length}×` : t.widgets.nothingYet}
		sub={t.widgets.other.examples}
	/>
{:else if others.length}
	<!-- the rest of the day as rows, each a tap away from its entry; nothing
	     logged, no card: adding is the + button -->
	<div class="rounded-[24px] bg-card p-2 shadow-card">
		<div class="flex items-baseline justify-between px-2.5 pt-1.5 pb-1">
			<h3 class="text-[14px] leading-[18px] font-semibold">
				{t.widgets.other.heading(home.isToday)}
			</h3>
			<span class="tnum text-[13px] text-muted">{others.length}</span>
		</div>
		<ul>
			{#each others as e (e.id)}
				{@const detail = e.type === 'note' ? e.note : eventDetail(e, home.now) || e.note}
				<li>
					<button
						class="flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left active:bg-card-2"
						onclick={() => store.canLog && ui.open(e.type, e)}
					>
						<span class="grid size-10 shrink-0 place-items-center rounded-[12px] bg-card-2"
							><Doodle name={e.type} size={30} /></span
						>
						<span class="min-w-0 flex-1">
							<span class="block truncate text-[16px] leading-[20px] font-semibold"
								>{otherLabel(e)}</span
							>
							{#if detail}
								<span class="block truncate text-[13px] leading-[17px] text-muted">{detail}</span>
							{/if}
						</span>
						<span class="tnum text-[15px] font-medium">{time(e.start)}</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
{/if}
