<script lang="ts">
	// The running sleep's part of its live card: when to wake the baby (the bar
	// from falling asleep to the feed limit, cut into sleep cycles, and a chip per
	// cycle), or without a feed limit a short note, and the two wake buttons.
	import { clock } from '#lib/clock.svelte.ts';
	import { MIN, ageDays, time } from '#lib/format.ts';
	import { suggest } from '#lib/guidance/suggest.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { Info } from '@lucide/svelte';
	import Icon from '../../ui/Icon.svelte';
	import SleepNote from './SleepNote.svelte';

	let { sleep }: { sleep: EventOf<'sleep'> } = $props();

	const now = $derived(clock.now);

	const s = $derived(
		suggest({
			ageDays: ageDays(store.baby.birthDate, now),
			now,
			lastFeedStart: store.feedAnchor,
			sleepStart: sleep?.start ?? null,
			lastWake: null,
			...store.limit,
			cycleMin: store.cycle.minutes,
			wakeCycle: sleep?.data.wakeCycle
		})
	);
	/** before the wake window, in it, missed it (before the feed limit), past the limit */
	const phase = $derived.by(() => {
		if (!s.sleep) return 'before';
		if (now < s.sleep.window.from) return 'before';
		if (now <= s.sleep.window.to) return 'window';
		return s.latest !== null && now >= s.latest ? 'overdue' : 'after';
	});
	const missed = $derived(phase === 'after' || phase === 'overdue');

	// The bar: falling asleep to the feed limit (or the end of the window before
	// the first feed is logged), growing with the clock once past it.
	const lineEnd = $derived(sleep && s.sleep ? Math.max(s.latest ?? s.sleep.window.to, now) : null);
	const at = (ms: number) =>
		sleep && lineEnd
			? Math.max(0, Math.min(100, ((ms - sleep.start) / (lineEnd - sleep.start)) * 100))
			: 0;
	const cycleEnd = (k: number) => (sleep && s.sleep ? sleep.start + k * s.sleep.cycleMin * MIN : 0);
	// Cut into cycles; yellow only where the wake window overlaps one, so it can
	// span the gap between two.
	const segments = $derived.by(() => {
		if (!sleep || !s.sleep || !lineEnd) return [];
		const out = [];
		for (let k = 1; cycleEnd(k - 1) < lineEnd; k++) {
			const a = cycleEnd(k - 1);
			const b = Math.min(cycleEnd(k), lineEnd);
			const pct = (ms: number) => ((ms - a) / (b - a)) * 100;
			const from = Math.max(a, s.sleep.window.from);
			const to = Math.min(b, s.sleep.window.to);
			out.push({
				k,
				from: at(a),
				to: at(b),
				fill: Math.max(0, Math.min(100, pct(now))),
				band: to > from ? { left: pct(from), width: pct(to) - pct(from) } : null
			});
		}
		return out;
	});
	// One chip per cycle that ends by the limit, the last four at most.
	const chips = $derived.by(() => {
		if (!s.sleep) return [];
		const count = s.latest !== null ? s.sleep.cyclesPlanned : s.sleep.cyclesDone + 1;
		const first = Math.max(1, count - 3);
		return Array.from({ length: count - first + 1 }, (_, i) => first + i);
	});
	const picked = $derived(!!s.sleep && s.sleep.suggested !== s.sleep.recommended);
	function pickCycle(k: number) {
		if (!s.sleep) return;
		store.setWakeCycle(k === s.sleep.cyclesPlanned || k === s.sleep.wakeCycle ? null : k);
	}
	let showTip = $state(false);
</script>

{#if s.sleep && lineEnd}
	{@const plan = s.sleep}
	<!-- one group answers "when do I wake the baby": heading, bar, chips -->
	<div class="mt-4 rounded-[22px] bg-card/55 p-3">
		<div class="flex items-center justify-between gap-2">
			<span class="text-sm font-semibold">{t.live.sleep.whenToWake}</span>
			<span class="flex items-center gap-1 text-[13px]">
				<!-- the feed deadline had passed before the baby fell asleep -->
				<span class="tnum font-medium"
					>{plan.window.from === plan.window.to
						? t.live.sleep.wakeNow
						: t.live.sleep.window(time(plan.window.from), time(plan.window.to))}</span
				>
				<button
					class={[
						'-my-3 -mr-3 grid size-11 shrink-0 place-items-center rounded-full',
						showTip ? 'text-ink' : 'text-muted'
					]}
					onclick={() => (showTip = !showTip)}
					aria-label={t.live.sleep.tip}
					aria-expanded={showTip}
				>
					<Info size={15} />
				</button>
			</span>
		</div>
		{#if showTip}
			<p class="mt-1 text-xs leading-snug">
				{t.live.sleep.cycleNote(plan.cycleMin, store.cycle.learned)}
				{t.sleep.lightSleepTip}
			</p>
		{/if}

		<!-- the rail: filled so far, the wake window yellow, a sun on the wake-up, a dot on now -->
		<div class="relative mt-7">
			<div class="relative h-3">
				{#each segments as g (g.k)}
					{@const l = g.k === 1 ? 0 : 1.5}
					{@const r = g.to >= 100 ? 0 : 1.5}
					<div
						class="absolute inset-y-0 overflow-hidden rounded-full bg-sleep-soft"
						style:left="calc({g.from}% + {l}px)"
						style:width="calc({g.to - g.from}% - {l + r}px)"
					>
						<div class="absolute inset-0 rounded-full border border-[var(--c-night)]/55"></div>
						{#if g.band}
							<div
								class="absolute inset-y-0 bg-accent"
								style:left="{g.band.left}%"
								style:width="{g.band.width}%"
							></div>
						{/if}
						<div
							class="absolute inset-y-0 left-0 bg-[var(--c-night)]"
							style:width="{g.fill}%"
						></div>
					</div>
				{/each}
			</div>
			<span
				class="absolute -inset-y-1 z-10 w-0.5 -translate-x-1/2 rounded-full bg-ink"
				style:left="{at(plan.suggested)}%"
			></span>
			<span class="absolute -top-[22px] z-10 -translate-x-1/2" style:left="{at(plan.suggested)}%"
				><Icon name="sun" size={18} /></span
			>
			<span
				class="absolute top-1/2 z-20 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-ink"
				style:left="{at(now)}%"
			></span>
		</div>

		{#snippet moment(word: string, ms: number, cls = '')}
			<div class={['tnum', cls]}>
				<div class="text-xs leading-tight font-medium">{word}</div>
				<div class="text-[15px] leading-tight font-semibold">{time(ms)}</div>
			</div>
		{/snippet}
		<div class="mt-2 grid grid-cols-3">
			{@render moment(t.live.sleep.fellAsleep, sleep.start)}
			{@render moment(t.live.sleep.now, now, 'text-center')}
			{#if s.latest !== null}{@render moment(t.live.sleep.limit, s.latest, 'text-right')}{/if}
		</div>

		<div class="mt-3 flex gap-1.5">
			{#each chips as k (k)}
				{@const wake = k === plan.wakeCycle}
				{@const done = cycleEnd(k) <= now}
				<button
					class={[
						'h-[52px] min-w-0 flex-1 rounded-2xl px-1 py-1.5 text-center transition-transform active:scale-95',
						wake ? 'bg-accent text-accent-ink' : done ? 'bg-card text-muted' : 'bg-card'
					]}
					disabled={done || !store.canLog}
					aria-pressed={wake}
					onclick={() => pickCycle(k)}
				>
					<div
						class="flex h-4 items-center justify-center gap-1 overflow-hidden text-xs leading-4 whitespace-nowrap"
					>
						<!-- a past cycle is greyed out; at four chips an icon left no room for the label -->
						{#if wake}<Icon name="sun" size={14} />{/if}
						{wake ? t.live.sleep.wake : t.live.sleep.cycleNth(k)}{#if !wake && done}<span
								class="sr-only"
							>
								{t.live.sleep.cyclePast}</span
							>{/if}
					</div>
					<div class="tnum h-6 text-lg leading-6 font-semibold">
						{time(wake ? plan.suggested : cycleEnd(k))}
					</div>
				</button>
			{/each}
		</div>

		{#if picked && store.canLog}
			<button
				class="mt-1 h-11 w-full text-[13px] font-semibold underline"
				onclick={() => store.setWakeCycle(null)}
			>
				{t.live.sleep.backTo(time(plan.recommended))}
			</button>
		{/if}
	</div>

	{#if missed && s.latest !== null}
		<div
			class="tnum mt-3 rounded-2xl bg-[#c2453b] px-3 py-2 text-center text-sm font-semibold text-white"
		>
			{phase === 'overdue'
				? t.live.sleep.overdueSince(time(s.latest))
				: t.live.sleep.wakeBy(time(s.latest))}
		</div>
	{/if}
{:else}
	<SleepNote {sleep} {s} />
{/if}

<!-- how the baby woke teaches the app its own cycle length -->
<div class={['mt-3 grid grid-cols-2 gap-2', !store.canLog && 'hidden']}>
	<button class="btn-primary h-14 text-[15px]" onclick={() => store.stopSleep(Date.now(), 'self')}>
		<Icon name="sun" size={20} />{t.sleep.wokeSelf}
	</button>
	<button
		class="h-14 rounded-full bg-card text-[15px] font-semibold"
		onclick={() => store.stopSleep(Date.now(), 'us')}
	>
		{t.sleep.wokeUs}
	</button>
</div>
