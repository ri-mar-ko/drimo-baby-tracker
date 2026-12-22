<script lang="ts">
	// The top of Home: the baby's name and age. A tap opens the age in the other
	// ways it gets asked for: days, weeks, months, and which one is running.
	import { ChevronDown } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { ageCalendar, ageDays, ageLabel } from '#lib/format.ts';
	import { dateFormatter, t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import BottomSheet from '../ui/BottomSheet.svelte';

	const age = $derived(Math.max(0, ageDays(store.baby.birthDate, clock.now)));
	const dmy = dateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric' });
	const weekdayFmt = dateFormatter({ weekday: 'long' });
	// The birth date as a local day: new Date('2026-11-28') would be UTC midnight,
	// which is still the day before west of Greenwich.
	const birth = $derived.by(() => {
		const [y, m, d] = store.baby.birthDate.split('-').map(Number);
		return new Date(y, m - 1, d);
	});
	const born = $derived(dmy.format(birth));
	const weekday = $derived(weekdayFmt.format(birth));
	let open = $state(false);

	const cal = $derived(ageCalendar(store.baby.birthDate, clock.now));
	const rows = $derived([
		{ label: t.home.age.inDays, value: t.home.age.days(age) },
		{ label: t.home.age.inWeeks, value: t.home.age.weeks(Math.floor(age / 7), age % 7) },
		{ label: t.home.age.inMonths, value: t.home.age.months(cal.months, cal.days) },
		{
			label: t.home.age.current,
			value: t.home.age.running(age + 1, Math.floor(age / 7) + 1, cal.months + 1)
		},
		{ label: t.home.age.born, value: `${born} (${weekday})` }
	]);
</script>

<!-- one short row: the name, and the age on a pill that says it can be tapped -->
<button
	class="mb-2 flex h-11 w-full items-center justify-between gap-3 text-left active:opacity-70"
	aria-label={t.home.age.aria(store.baby.name, ageLabel(age))}
	onclick={() => (open = true)}
>
	<span class="min-w-0 truncate text-[26px] leading-[32px] font-semibold tracking-tight"
		>{store.baby.name}</span
	>
	<span
		class="tnum flex h-9 shrink-0 items-center gap-1 rounded-full bg-card pr-2.5 pl-3.5 text-[14px] font-semibold shadow-card"
	>
		{ageLabel(age)}
		<ChevronDown size={16} class="text-muted" aria-hidden="true" />
	</span>
</button>

<BottomSheet {open} title={t.home.age.title(store.baby.name)} onclose={() => (open = false)}>
	<div class="rounded-3xl bg-card px-4 shadow-card">
		{#each rows as r (r.label)}
			<div
				class="flex min-h-14 items-center justify-between gap-4 border-b border-line py-2 last:border-0"
			>
				<span class="shrink-0 text-sm text-muted">{r.label}</span>
				<span class="tnum text-right text-[16px] leading-snug font-semibold">{r.value}</span>
			</div>
		{/each}
	</div>
</BottomSheet>
