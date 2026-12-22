<script lang="ts">
	// The widgets of Home for the selected day: the action widgets (sleep,
	// feeding, diapers, growth) with their one-tap buttons, then half-width tiles, then
	// two lists: Daily (a row and a one-tap button per daily item) and Other. What is
	// happening right now is the Now card above; these say what it doesn't. A
	// running sleep or breastfeed is the Now card, so its widget steps aside.
	// Each phone hides and orders its own widgets (homeLayout). Each card is its
	// own file under widgets/; what they all read for the day is HomeDay.
	import { flip } from 'svelte/animate';
	import { dailyRows } from '#lib/daily.ts';
	import { homeLayout } from '#lib/homeLayout.svelte.ts';
	import {
		WIDGETS,
		layoutFor,
		unusedWidgets,
		widgetTitle,
		type Slot,
		type WidgetId
	} from '#lib/homeWidgets.ts';
	import { t } from '#lib/i18n.ts';
	import { Sorter } from '#lib/sorter.svelte.ts';
	import { store } from '#lib/store.svelte.ts';
	import { SlidersHorizontal } from '@lucide/svelte';
	import DailySheet from './DailySheet.svelte';
	import DailyCard from './widgets/DailyCard.svelte';
	import { HomeDay, type CardBase } from './widgets/day.svelte.ts';
	import DiaperWidget from './widgets/DiaperWidget.svelte';
	import FeedWidget from './widgets/FeedWidget.svelte';
	import GrowthWidget from './widgets/GrowthWidget.svelte';
	import MealWidget from './widgets/MealWidget.svelte';
	import OtherCard from './widgets/OtherCard.svelte';
	import SleepWidget from './widgets/SleepWidget.svelte';
	import TummyWidget from './widgets/TummyWidget.svelte';

	let { day }: { day: number } = $props();

	const home = new HomeDay(() => day);
	const isToday = $derived(home.isToday);

	// --- layout -------------------------------------------------------------------

	// The way out of arranging (Done) never depends on the day shown.
	const editing = $derived(homeLayout.editing);
	const daily = $derived(
		dailyRows(store.live, day, store.baby.enabledTypes, store.baby.dailyItems)
	);
	const slots = $derived(
		layoutFor(
			homeLayout.saved,
			home.age,
			store.baby.enabledTypes,
			// Daily stays while a parent could add an item from it.
			daily.length === 0 && (!store.baby.enabledTypes.includes('medicine') || !store.canManage)
				? ['vitaminD']
				: []
		)
	);
	let dailyOpen = $state(false);
	// A running timer is the Now card; its widget comes back when it ends.
	const replaced = (id: WidgetId) =>
		isToday &&
		((id === 'sleep' && !!store.activeSleep) ||
			(id === 'feed' && store.activeFeed?.data.kind === 'breast'));
	const shown = (s: Slot) => (s.on || editing) && (editing || !replaced(s.id));
	const actions = $derived(slots.filter((s) => WIDGETS[s.id].kind === 'action' && shown(s)));
	const tiles = $derived(slots.filter((s) => WIDGETS[s.id].kind === 'tile' && shown(s)));
	// The lists close the screen, full width and always in this order.
	const rest = $derived(
		(['vitaminD', 'other'] as const).flatMap((id) => slots.filter((s) => s.id === id && shown(s)))
	);

	const group = (kind: 'action' | 'tile') =>
		slots.filter((s) => WIDGETS[s.id].kind === kind).map((s) => s.id);
	const sortActions = new Sorter(
		() => group('action'),
		(ids) => homeLayout.setOrder([...(ids as WidgetId[]), ...group('tile')])
	);
	const sortTiles = new Sorter(
		() => group('tile'),
		(ids) => homeLayout.setOrder([...group('action'), ...(ids as WidgetId[])])
	);
	const edit = () => isToday && (homeLayout.editing = true);
	// Leaving Home ends arranging.
	$effect(() => () => {
		homeLayout.editing = false;
	});

	// A widget nobody has used for two weeks: offer to hide it, once. Not
	// Daily in a family that never set up a daily item (it says "Add").
	const unused = $derived(
		isToday && !editing
			? unusedWidgets(store.live, slots, home.now, daily.length ? [] : ['vitaminD']).filter(
					(id) => !homeLayout.declined.ids.includes(id)
				)
			: []
	);
	const dailyNames = $derived(daily.map((r) => r.name));
	const title = (id: WidgetId) => widgetTitle(id, dailyNames);
	// Other leaves out what Daily shows, while Daily is on this phone's Home.
	const dailyOn = $derived(!!slots.find((s) => s.id === 'vitaminD')?.on);
</script>

{#snippet widget(s: Slot)}
	{@const def = WIDGETS[s.id]}
	{@const sorter = def.kind === 'action' ? sortActions : sortTiles}
	{@const card: CardBase = {
		def,
		editing,
		hidden: !s.on,
		lifted: sorter.dragging === s.id,
		onedit: edit,
		ontoggle: () => homeLayout.toggle(s.id),
		// The lists keep their place at the end.
		ongrab:
			def.kind === 'list'
				? undefined
				: (e: PointerEvent) =>
						sorter.start(e, s.id, def.kind, def.kind === 'action' ? 'list' : 'grid')
	}}
	{#if s.id === 'sleep'}
		<SleepWidget {card} {home} />
	{:else if s.id === 'feed'}
		<FeedWidget {card} {home} />
	{:else if s.id === 'diaper'}
		<DiaperWidget {card} {home} />
	{:else if s.id === 'tummy'}
		<TummyWidget {card} {home} />
	{:else if s.id === 'growth'}
		<GrowthWidget {card} {home} />
	{:else if s.id === 'meal'}
		<MealWidget {card} {home} />
	{:else if s.id === 'vitaminD'}
		<DailyCard {card} {home} {daily} onopen={() => (dailyOpen = true)} />
	{:else}
		<OtherCard {card} {home} {daily} {dailyOn} />
	{/if}
{/snippet}

<div class="space-y-2.5">
	{#each unused.slice(0, 1) as id (id)}
		<div class="flex items-center gap-2 rounded-[24px] bg-card-2 py-2 pr-2 pl-4" role="status">
			<p class="min-w-0 flex-1 text-[13px] leading-snug">
				{t.widgets.unused.before}<b>{title(id)}</b>{t.widgets.unused.after}
			</p>
			<button
				class="h-11 shrink-0 rounded-full px-3 text-sm font-medium text-muted"
				onclick={() => homeLayout.decline(id)}>{t.widgets.unused.keep}</button
			>
			<button
				class="h-11 shrink-0 rounded-full bg-card px-4 text-sm font-semibold shadow-card"
				onclick={() => {
					homeLayout.toggle(id);
					store.showToast(t.widgets.unused.hidden(title(id)), () => homeLayout.toggle(id));
				}}>{t.widgets.unused.hide}</button
			>
		</div>
	{/each}

	{#if editing}
		<p class="px-1 text-[12px] leading-[16px] text-muted">
			{t.widgets.arrange.help}
		</p>
	{/if}
	{#each actions as s (s.id)}
		<div data-sort-group="action" data-sort-id={s.id} animate:flip={{ duration: 200 }}>
			{@render widget(s)}
		</div>
	{/each}
	<div class="grid grid-cols-2 gap-2.5">
		{#each tiles as s, i (s.id)}
			<!-- an odd tile out takes the whole row instead of leaving a hole -->
			<div
				class={[!editing && tiles.length % 2 === 1 && i === tiles.length - 1 && 'col-span-2']}
				data-sort-group="tile"
				data-sort-id={s.id}
				animate:flip={{ duration: 200 }}
			>
				{@render widget(s)}
			</div>
		{/each}
	</div>
	{#each rest as s (s.id)}{@render widget(s)}{/each}
	{#if isToday && !editing}
		<button
			class="mx-auto flex h-11 items-center gap-1.5 px-4 text-[14px] font-medium text-muted"
			onclick={edit}
		>
			<SlidersHorizontal size={15} />{t.widgets.arrange.edit}
		</button>
	{:else if editing}
		<button
			class="mx-auto flex h-11 items-center px-4 text-[14px] font-medium text-muted underline"
			onclick={() => homeLayout.reset()}>{t.widgets.arrange.reset}</button
		>
	{/if}
</div>

{#if editing}
	<div class="fixed inset-x-0 bottom-0 z-30">
		<div class="h-5 bg-linear-to-t from-bg to-transparent"></div>
		<div class="mx-auto max-w-[480px] bg-bg px-4 pt-1 pb-[max(env(safe-area-inset-bottom),1rem)]">
			<button class="btn-primary" onclick={() => (homeLayout.editing = false)}
				>{t.widgets.arrange.done}</button
			>
		</div>
	</div>
{/if}

<DailySheet open={dailyOpen} rows={daily} {isToday} onclose={() => (dailyOpen = false)} />
