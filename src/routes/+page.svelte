<script lang="ts">
	// Home: the baby's name and age, the day (prev/next or swipe, to look at the
	// chart of another day), notices, the day chart, a live card while a timer
	// runs, and the widgets with their one-tap actions. Details open on tap;
	// everything else is logged from the + button, onto the day shown.
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { clock } from '#lib/clock.svelte.ts';
	import { homeLayout } from '#lib/homeLayout.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { MIN, addDays, startOfDay } from '#lib/format.ts';
	import { store } from '#lib/store.svelte.ts';
	import { swipe } from '#lib/swipe.ts';
	import DateNav from '#lib/components/DateNav.svelte';
	import JournalList from '#lib/components/JournalList.svelte';
	import DayLanes from '#lib/components/charts/DayLanes.svelte';
	import AgeBar from '#lib/components/home/AgeBar.svelte';
	import AlertsCard from '#lib/components/home/AlertsCard.svelte';
	import FirstSteps from '#lib/components/home/FirstSteps.svelte';
	import HomeWidgets from '#lib/components/home/HomeWidgets.svelte';
	import NowCard from '#lib/components/home/NowCard.svelte';
	import Offers from '#lib/components/home/Offers.svelte';
	import StageNotice from '#lib/components/home/StageNotice.svelte';

	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const day = $derived(store.selectedDay);
	const isToday = $derived(day === startOfDay(now));
	const go = (n: number) => (store.selectedDay = addDays(day, n));
	// Arranging is for today's Home; it never outlives a change of day (the arrows
	// or the calendar), so the tab bar and the + come back with the day.
	$effect(() => {
		if (!isToday) homeLayout.editing = false;
	});

	// Home-screen shortcuts (long-press the app icon): /?action=sleep etc.
	const shortcut = page.url.searchParams.get('action');
	if (shortcut === 'sleep' || shortcut === 'feed' || shortcut === 'diaper') {
		ui.open(shortcut);
		goto(resolve('/'), { replace: true });
	}
</script>

<div class="lg:grid lg:grid-cols-[minmax(0,448px)_minmax(0,1fr)] lg:items-start lg:gap-8">
	<div>
		<AgeBar />
		<div class="mb-2.5"><DateNav /></div>

		<div
			class="space-y-2.5"
			{@attach swipe({
				next: () => go(1),
				prev: () => go(-1),
				// While arranging, a drag moves tiles, not the day.
				canNext: () => !isToday && !homeLayout.editing,
				canPrev: () => !homeLayout.editing
			})}
		>
			{#if isToday}<FirstSteps /><StageNotice /><Offers /><AlertsCard />{/if}
			<DayLanes
				{day}
				events={store.eventsOn(day, now)}
				{now}
				nightStartHour={store.baby.nightStartHour}
				nightEndHour={store.baby.nightEndHour}
			/>
			{#if isToday}<NowCard {day} />{/if}
			<HomeWidgets {day} />
		</div>
	</div>
	<!-- wide screens: the day's entries beside Home -->
	<aside class="hidden lg:block lg:pt-[106px]"><JournalList /></aside>
</div>
