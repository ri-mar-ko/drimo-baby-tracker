<script lang="ts">
	// A running sleep with no feed limit to wake for: which sleep of the day this
	// is, the parents' own nap cap or morning time if set, and how long this
	// sleep usually lasts.
	import { clock } from '#lib/clock.svelte.ts';
	import { MIN, ageDays, duration, startOfDay, time } from '#lib/format.ts';
	import type { Suggestion } from '#lib/guidance/suggest.ts';
	import { capPlan, usual } from '#lib/guidance/usual.ts';
	import { t } from '#lib/i18n.ts';
	import { NIGHT_FROM_DAYS, isNightSleep, startsAtNight } from '#lib/sleepNight.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import Icon from '../../ui/Icon.svelte';

	let { sleep, s }: { sleep: EventOf<'sleep'>; s: Suggestion } = $props();

	const now = $derived(clock.now);

	// No feed limit to wake for: the parents' own nap cap or morning time, if set,
	// and how long this sleep usually lasts (from about 3 months, the baby's own data).
	const cap = $derived(
		sleep && !s.sleep
			? capPlan({
					sleepStart: sleep.start,
					now,
					cycleMin: store.cycle.minutes,
					...store.night,
					napCapMin: store.baby.napCapMin,
					morningWakeMin: store.baby.morningWakeMin
				})
			: null
	);
	const minute = $derived(Math.floor(now / MIN) * MIN);
	const usually = $derived(
		sleep && !s.sleep
			? usual({
					events: store.live,
					now: minute,
					ageDays: ageDays(store.baby.birthDate, minute),
					...store.night
				}).sleepsFor
			: null
	);

	// Without a wake time the card is simple: the timer, which sleep of the day
	// this is, and the two wake buttons (they keep teaching the cycle length).
	const sleepKind = $derived.by(() => {
		if (!sleep) return '';
		const today = startOfDay(now);
		const { nightStartHour: a, nightEndHour: b } = store.baby;
		const age = ageDays(store.baby.birthDate, now);
		const earlier = store.live.filter(
			(e) => e.type === 'sleep' && e.id !== sleep.id && e.start >= today && e.start < sleep.start
		);
		// Before a day and night rhythm there are no naps and nights, just sleeps.
		if (age < NIGHT_FROM_DAYS) return t.live.sleep.nthSleepToday(earlier.length + 1);
		if (startsAtNight(sleep.start, a, b)) return t.live.sleep.nightSleep;
		const naps = earlier.filter((e) => !isNightSleep(e.start, e.end ?? now, a, b)).length;
		return t.live.sleep.nthNapToday(naps + 1);
	});
</script>

<div class="mt-4 space-y-2 rounded-[22px] bg-card/55 p-3 text-[14px] leading-[18px]">
	<p class="tnum">
		<b>{sleepKind.replace(/^./, (c) => c.toUpperCase())}</b>
		{#if s.limit === 'off' && !cap}<span class="text-muted"> · {t.live.sleep.noLimit}</span>{/if}
	</p>
	{#if cap}
		<p class="tnum flex items-center gap-2">
			<Icon name="sun" size={20} />
			<span>
				{t.live.sleep.wakeAround} <b>{time(cap.window.from)}–{time(cap.window.to)}</b>
				<span class="text-muted">
					· {cap.kind === 'nap'
						? t.live.sleep.napCap(time(cap.target))
						: t.live.sleep.morningWake(time(cap.target))}</span
				>
			</span>
		</p>
	{/if}
	{#if usually}
		<p class="tnum text-muted">
			{usually.kind === 'nap'
				? t.live.sleep.usuallyNap(duration(usually.ms), time(usually.until))
				: t.live.sleep.usuallyNight(duration(usually.ms), time(usually.until))}
		</p>
	{/if}
</div>
