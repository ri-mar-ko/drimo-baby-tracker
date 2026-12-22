<script lang="ts">
	// The sleep card of Home: how long the baby has been up (on a past day, how
	// long it slept), one grey line on when to wake or when sleep usually comes,
	// and the button that starts a sleep.
	import { duration, time } from '#lib/format.ts';
	import { usual } from '#lib/guidance/usual.ts';
	import { awakeSince } from '#lib/homeWidgets.ts';
	import { t } from '#lib/i18n.ts';
	import { NIGHT_FROM_DAYS, sleepDay } from '#lib/sleepNight.ts';
	import { store } from '#lib/store.svelte.ts';
	import { Play } from '@lucide/svelte';
	import Widget from '../Widget.svelte';
	import { btn, onFill, rail } from './buttons.ts';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let { card, home }: { card: CardBase; home: HomeDay } = $props();

	const sd = $derived(sleepDay(home.events, home.day, home.now, ...home.night));
	const lastSleep = $derived(store.lastEndedSleep);
	// Awake: how long the baby has been up is what the parents go by, not the last
	// sleep. "yesterday" before midnight; no duration from a day back (a gap in the record).
	const up = $derived(awakeSince(lastSleep?.end ?? null, home.now));
	const sleepValue = $derived(
		home.blank
			? '—'
			: !home.isToday
				? duration(home.sum.sleepMs)
				: lastSleep?.end
					? up
						? t.widgets.sleep.awakeFor(duration(up.ms))
						: t.sleep.awake
					: t.widgets.nothingYet
	);
	// The grey line when there is nothing to act on (no wake window, no usual
	// time): since when the baby is up and how long the last sleep was. Naps are on the
	// detail page.
	const sleepSub = $derived.by(() => {
		if (home.blank) return t.widgets.noEntries;
		if (!home.isToday)
			// Naps and night only once there is a day and night rhythm.
			return home.age >= NIGHT_FROM_DAYS
				? t.widgets.sleep.naps(sd.naps, sd.longestNightMs ? duration(sd.longestNightMs) : null)
				: t.widgets.sleep.longest(duration(home.sum.longestSleepMs));
		if (!lastSleep?.end)
			return store.canLog ? t.widgets.sleep.tapWhenAsleep : t.widgets.noEntryToday;
		return t.widgets.sleep.since(
			up?.day ?? null,
			time(lastSleep.end),
			duration(lastSleep.end - lastSleep.start)
		);
	});
	const sleepStat = $derived(
		home.isToday && lastSleep?.end
			? { label: t.widgets.sleep.sleptToday, value: duration(home.sum.sleepMs) }
			: undefined
	);
	// From about 3 months: when the next sleep usually starts, from the baby's own days.
	const around = $derived(
		home.awake
			? usual({ events: store.live, now: home.now, ageDays: home.age, ...store.night }).asleepAround
			: null
	);
	const plan = $derived(home.plan);
</script>

<!-- One grey line a widget: when to wake if a feed limit applies, else when the
     baby usually falls asleep. The other one is on the sleep detail page. -->
{#snippet sleepNote()}
	{#if plan?.wake}
		<p>
			{t.widgets.sleep.wakeIfAsleepNow}
			{#if plan.wake.from === plan.wake.to}<b>{t.widgets.sleep.wakeRightAway}</b>{:else}<b
					>{time(plan.wake.from)}–{time(plan.wake.to)}</b
				>{/if}
		</p>
	{:else if around}
		<p>
			{around.kind === 'night' ? t.widgets.sleep.bedtimeAround : t.widgets.sleep.asleepAround}
			<b>{time(around.at)}</b>
			{#if around.at > home.now}· {t.widgets.inSpan(duration(around.at - home.now))}{/if}
		</p>
	{/if}
{/snippet}

{#snippet sleepActions()}
	<div class={rail}>
		<button
			class={[
				btn,
				'min-w-0 flex-1 gap-1.5 bg-[var(--c-night)] shadow-card active:scale-[0.98]',
				onFill
			]}
			onclick={() => store.startSleep(Date.now())}
		>
			<Play size={14} fill="currentColor" />{t.widgets.sleep.startNow}
		</button>
	</div>
{/snippet}

<Widget
	{...card}
	href={home.href('sleep')}
	value={sleepValue}
	sub={sleepSub}
	stat={sleepStat}
	bars={{
		a: home.week.map((d) => d.nightSleepMs),
		b: home.week.map((d) => d.daySleepMs),
		color: 'var(--c-night)',
		colorB: 'var(--c-day)'
	}}
	note={plan?.wake || around ? sleepNote : undefined}
	actions={home.acting ? sleepActions : undefined}
/>
