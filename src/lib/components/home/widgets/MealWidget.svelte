<script lang="ts">
	// The meals tile of Home: how many meals on the day shown and what was eaten.
	// Without logging rights a tap opens the journal on Other.
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import Widget from '../Widget.svelte';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let { card, home }: { card: CardBase; home: HomeDay } = $props();

	// Meals: a record, no target.
	const meals = $derived(
		store.live.filter((e): e is EventOf<'meal'> => e.type === 'meal' && home.inDay(e.start))
	);
	function openOthers() {
		ui.journalFilter = 'other';
		goto(resolve('/journal'));
	}
</script>

<Widget
	{...card}
	onopen={store.canLog ? () => ui.open('meal') : openOthers}
	value={meals.length ? `${meals.length}×` : t.widgets.nothingYet}
	sub={meals.length
		? [...new Set(meals.flatMap((m) => (m.data.foods ?? '').split(',').map((f) => f.trim())))]
				.filter(Boolean)
				.join(', ') || (home.isToday ? t.format.today : '')
		: home.isToday && store.canLog
			? t.widgets.meal.tapToLog
			: t.widgets.noEntry}
/>
