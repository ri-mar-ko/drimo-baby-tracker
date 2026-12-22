<script lang="ts">
	// Month calendar in a bottom sheet. Picks a day, the week containing it, or
	// the whole month, depending on `period`. Dots mark days with entries.
	import { t } from '#lib/i18n.ts';
	import type { Period } from '#lib/periods.ts';
	import BottomSheet from './ui/BottomSheet.svelte';
	import MonthGrid from './ui/MonthGrid.svelte';

	let {
		open,
		period,
		value,
		hasData,
		onselect,
		onclose
	}: {
		open: boolean;
		period: Period;
		value: number;
		hasData: (day: number) => boolean;
		onselect: (day: number) => void;
		onclose: () => void;
	} = $props();

	const title = $derived(
		period === 'day'
			? t.journal.calendar.pickDay
			: period === 'week'
				? t.journal.calendar.pickWeek
				: t.journal.calendar.pickMonth
	);
</script>

<BottomSheet {open} {title} {onclose}>
	<div class="pb-2">
		<MonthGrid {period} {value} {hasData} {onselect} />
	</div>
</BottomSheet>
