<script lang="ts">
	// Things the baby's age makes worth asking, once: switch on meals around the
	// start of solids, and whether the baby already rolls or crawls (the tummy
	// target then ends). Nothing changes without a tap; "no" is remembered on
	// this phone and both stay available in the settings.
	import { clock } from '#lib/clock.svelte.ts';
	import { ageDays } from '#lib/format.ts';
	import { homeLayout } from '#lib/homeLayout.svelte.ts';
	import { widgetOn } from '#lib/homeWidgets.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';

	const KEY = 'drimo-offers-declined';
	let declined = $state<string[]>(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
	function decline(id: string) {
		declined = [...declined, id];
		localStorage.setItem(KEY, JSON.stringify(declined));
	}

	/** WHO advice: solids at about 6 months; the plan gives the range by country. */
	const MEAL_FROM_DAYS = 184;
	const MOBILE_FROM_DAYS = 123;

	const age = $derived(ageDays(store.baby.birthDate, clock.now));
	const types = $derived(store.baby.enabledTypes);
	const offer = $derived.by(() => {
		if (!store.canManage) return null;
		if (age >= MEAL_FROM_DAYS && !types.includes('meal') && !declined.includes('meal'))
			return {
				id: 'meal',
				text: t.home.offers.meal,
				yes: t.home.offers.mealYes,
				no: t.home.offers.notNow
			};
		if (
			age >= MOBILE_FROM_DAYS &&
			types.includes('tummy') &&
			// only where the tummy tile is on Home: without it there is no target to drop
			widgetOn(homeLayout.saved, 'tummy') &&
			store.baby.mobile === undefined &&
			!declined.includes('mobile')
		)
			return {
				id: 'mobile',
				text: t.home.offers.mobile,
				yes: t.home.offers.mobileYes,
				no: t.home.offers.notYet
			};
		return null;
	});

	function accept(id: string) {
		if (id === 'meal') store.baby.enabledTypes = [...types, 'meal'];
		else store.baby.mobile = true;
		store.saveProfile();
	}
</script>

{#if offer}
	{@const o = offer}
	<div class="rounded-[22px] bg-accent/30 p-3.5" role="status">
		<p class="text-[14px] leading-snug">{o.text}</p>
		<div class="mt-2.5 flex gap-2">
			<button
				class="h-11 flex-1 rounded-full bg-card text-sm font-medium"
				onclick={() => decline(o.id)}>{o.no}</button
			>
			<button
				class="h-11 flex-1 rounded-full bg-ink text-sm font-medium text-bg"
				onclick={() => accept(o.id)}>{o.yes}</button
			>
		</div>
	</div>
{/if}
