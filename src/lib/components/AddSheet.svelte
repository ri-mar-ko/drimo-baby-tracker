<script lang="ts">
	import { clock } from '#lib/clock.svelte.ts';
	import { clock as stopwatch } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { tummyMs } from '#lib/stats.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { BabyEvent, EventOf, EventType } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import BottomSheet from './ui/BottomSheet.svelte';
	import Doodle from './ui/Doodle.svelte';
	import SleepPane from './sheets/SleepPane.svelte';
	import FeedPane from './sheets/FeedPane.svelte';
	import DiaperPane from './sheets/DiaperPane.svelte';
	import TummyPane from './sheets/TummyPane.svelte';
	import ExtraPane from './sheets/ExtraPane.svelte';
	import MedicinePane from './sheets/MedicinePane.svelte';
	import MealPane from './sheets/MealPane.svelte';
	import VisitPane from './sheets/VisitPane.svelte';

	// Diaper bottom right: the most-used tile, nearest the thumb.
	const core = ['sleep', 'feed', 'tummy', 'diaper'] as const;
	const extras = [
		'meal',
		'vitaminD',
		'medicine',
		'bath',
		'temp',
		'growth',
		'visit',
		'note'
	] as const;
	const oneTap = new Set<EventType>(['vitaminD', 'bath']);

	const tint: Record<(typeof core)[number], string> = {
		sleep: 'bg-sleep-soft',
		feed: 'bg-feed-soft',
		diaper: 'bg-diaper-soft',
		tummy: 'bg-tummy-soft'
	};

	const now = $derived(clock.now);
	const enabledExtras = $derived(extras.filter((x) => store.baby.enabledTypes.includes(x)));

	function status(type: (typeof core)[number]): string | null {
		if (type === 'sleep' && store.activeSleep)
			return `${t.sleep.sleeping} ${stopwatch(now - store.activeSleep.start)}`;
		if (type === 'feed' && store.activeFeed)
			return t.journal.add.running(stopwatch(now - store.activeFeed.start));
		if (type === 'tummy' && store.activeTummy)
			return t.journal.add.running(stopwatch(tummyMs(store.activeTummy, now)));
		return null;
	}

	function extra(type: (typeof extras)[number]) {
		// One tap, also on an earlier day being looked at: the toast names the day.
		if (oneTap.has(type)) {
			const at = ui.newTime();
			store.add({ type, start: at, end: at, data: {} } as Parameters<typeof store.add>[0]);
			ui.close();
		} else {
			ui.open(type);
		}
	}

	const typeTitle = (type: EventType) => (type === 'visit' ? t.events.visit : t.types[type]);
	const title = $derived(
		ui.sheet === null || ui.sheet === 'grid'
			? t.journal.add.title
			: ui.editing
				? t.journal.add.editing(typeTitle(ui.sheet))
				: typeTitle(ui.sheet)
	);

	// Typed views of the event being edited, per pane.
	const as = <K extends EventType>(e: BabyEvent | null, k: K) =>
		e?.type === k ? (e as EventOf<K>) : null;
</script>

<BottomSheet
	open={ui.sheet !== null}
	{title}
	onclose={() => ui.close()}
	onback={ui.fromGrid ? () => ui.back() : undefined}
>
	{#key `${ui.sheet}-${ui.editing?.id ?? 'new'}`}
		{#if ui.sheet === 'grid'}
			<div class="grid grid-cols-2 gap-3">
				{#each core as type (type)}
					{@const st = status(type)}
					<button
						class="flex h-36 flex-col justify-between rounded-[28px] bg-card p-4 text-left shadow-card transition-transform active:scale-[0.97]"
						onclick={() => ui.open(type)}
					>
						<span class={['grid size-14 place-items-center rounded-2xl', tint[type]]}>
							<Doodle name={type} size={46} />
						</span>
						<span>
							<span class="block text-[17px] leading-tight font-semibold">{t.types[type]}</span>
							{#if st}<span class="tnum text-sm font-medium text-feed">● {st}</span>{/if}
						</span>
					</button>
				{/each}
			</div>
			{#if enabledExtras.length}
				<div class="mt-4 mb-1 text-sm text-muted">{t.common.more}</div>
				<div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
					{#each enabledExtras as type (type)}
						<button
							class="flex h-[88px] w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-3xl bg-card shadow-card active:scale-95"
							onclick={() => extra(type)}
						>
							<Doodle name={type} size={36} />
							<span class="text-xs font-medium">{t.types[type]}</span>
						</button>
					{/each}
				</div>
			{/if}
		{:else if ui.sheet === 'sleep'}
			<SleepPane editing={as(ui.editing, 'sleep')} />
		{:else if ui.sheet === 'feed'}
			<FeedPane editing={as(ui.editing, 'feed')} />
		{:else if ui.sheet === 'diaper'}
			<DiaperPane editing={as(ui.editing, 'diaper')} />
		{:else if ui.sheet === 'tummy'}
			<TummyPane editing={as(ui.editing, 'tummy')} />
		{:else if ui.sheet === 'medicine'}
			<MedicinePane editing={as(ui.editing, 'medicine')} />
		{:else if ui.sheet === 'meal'}
			<MealPane editing={as(ui.editing, 'meal')} />
		{:else if ui.sheet === 'visit'}
			<VisitPane editing={as(ui.editing, 'visit')} />
		{:else if ui.sheet}
			<ExtraPane
				type={ui.sheet as 'temp' | 'growth' | 'note' | 'bath' | 'vitaminD'}
				editing={ui.editing}
			/>
		{/if}
	{/key}
</BottomSheet>
