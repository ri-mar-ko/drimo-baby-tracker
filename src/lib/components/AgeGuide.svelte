<script lang="ts">
	// Everything the app currently recommends for the baby's age, in one place.
	// All values come from guidance/tables.ts and update daily from birth date.
	import { ageDays, ageLabel } from '#lib/format.ts';
	import {
		NEWBORN_MAX_GAP_MIN,
		diaperMinText,
		feedIntervalFor,
		feedsPerDayFor,
		FORMULA_MAX_ML,
		formulaPerDayMl,
		lookup,
		sleepCycleMin,
		sleepPerDayH,
		tummyGuide,
		wakeWindowMin
	} from '#lib/guidance/tables.ts';
	import { pastNewborn } from '#lib/guidance/stages.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';

	const age = $derived(ageDays(store.baby.birthDate, Date.now()));
	const strict = $derived(!pastNewborn({ ageDays: age, ...store.limit }));
	const gap = $derived(
		strict ? Math.min(store.baby.maxFeedGapMin, NEWBORN_MAX_GAP_MIN) : store.baby.maxFeedGapMin
	);
	const when = $derived(strict ? 'all' : (store.baby.feedLimit ?? 'all'));
	const nightGap = $derived(
		!strict && when === 'all' && (store.baby.maxFeedGapNightMin ?? gap) !== gap
			? store.baby.maxFeedGapNightMin
			: undefined
	);
	/** "2–3 h" for whole hours, else both ends in full. */
	const hRange = (a: number, b: number) =>
		a % 60 === 0 && b % 60 === 0 ? `${a / 60}–${b / 60} ${t.format.h}` : `${h(a)} – ${h(b)}`;
	const h = (min: number) => {
		const hh = Math.floor(min / 60);
		const mm = min % 60;
		return mm ? `${hh} ${t.format.h} ${mm} ${t.format.min}` : `${hh} ${t.format.h}`;
	};

	const rows = $derived.by(() => {
		const feeding = store.baby.feedingType;
		const [iA, iB] = feedIntervalFor(feeding, age);
		const [fA, fB] = feedsPerDayFor(feeding, age);
		const weightG = store.lastWeight?.data.weightG ?? store.baby.birthWeightG;
		const ml = feeding !== 'breast' && weightG ? formulaPerDayMl(age, weightG) : null;
		const [sA, sB] = lookup(sleepPerDayH, age);
		const [wA, wB] = lookup(wakeWindowMin, age);
		const diapers = diaperMinText(age + 1);
		const tg = lookup(tummyGuide, age);
		return [
			{ label: t.types.feed, value: t.ageGuide.feeds(fA, fB, hRange(iA, iB)) },
			...(ml
				? [{ label: t.ageGuide.formula.label, value: t.ageGuide.formula.value(ml, FORMULA_MAX_ML) }]
				: []),
			{
				label: t.ageGuide.wake.label,
				value:
					when === 'off'
						? t.ageGuide.wake.off
						: t.ageGuide.wake.value({
								gap: h(gap),
								newborn: strict,
								dayOnly: when === 'day',
								night: nightGap ? h(nightGap) : undefined
							})
			},
			{ label: t.ageGuide.sleep.label, value: t.ageGuide.sleep.value(sA, sB) },
			{
				label: t.ageGuide.cycle.label,
				value: store.cycle.learned
					? t.ageGuide.cycle.learned(store.cycle.minutes, store.cycle.samples)
					: t.ageGuide.cycle.byAge(lookup(sleepCycleMin, age), store.cycle.samples)
			},
			{ label: t.ageGuide.awake.label, value: t.ageGuide.awake.value(wA, wB) },
			// After the first year there is no minimum, so no row.
			...(diapers ? [{ label: t.ageGuide.diapers, value: diapers }] : []),
			{ label: t.types.tummy, value: tg.hintHasTotal ? tg.hint : t.ageGuide.tummy(tg.hint, tg.min) }
		];
	});
</script>

<div class="rounded-[28px] bg-card p-2 shadow-card">
	<div class="px-3 pt-2 pb-1 text-sm text-muted">
		{t.ageGuide.forAge(ageLabel(age))}
	</div>
	{#each rows as r (r.label)}
		<div
			class="flex items-start justify-between gap-3 border-b border-line px-3 py-2.5 last:border-0"
		>
			<span class="text-[14px]">{r.label}</span>
			<span class="text-right text-[14px] font-semibold">{r.value}</span>
		</div>
	{/each}
</div>
