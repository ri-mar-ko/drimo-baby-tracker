<script lang="ts">
	// A running sleep, breastfeed or tummy time as a big live card with one-tap
	// controls, in place of the normal widget while it runs. A breathing border
	// says "running" (sleep indigo, feed coral, tummy green); it rests while a
	// feed is paused. The frame, header and today's number are in live/LiveFrame,
	// the sleep's wake plan in live/LiveSleep.
	import { clock } from '#lib/clock.svelte.ts';
	import { time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { segmentMs, tummyMs } from '#lib/stats.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { Side } from '#lib/types.ts';
	import type { TodayStat } from '#lib/homeWidgets.ts';
	import { Pause, Play } from '@lucide/svelte';
	import LiveFrame from './live/LiveFrame.svelte';
	import LiveSleep from './live/LiveSleep.svelte';

	let {
		kind,
		todayMin = 0,
		targetMin = 0,
		hint = '',
		stat,
		href
	}: {
		kind: 'sleep' | 'feed' | 'tummy';
		/** Tummy time: today's total so far, the day's target and how to get there. */
		todayMin?: number;
		targetMin?: number;
		hint?: string;
		/** Sleep and feed: today's number, as on the widget this card stands in for. */
		stat?: TodayStat;
		/** The detail page of this type, already resolved by the caller. */
		href?: string;
	} = $props();

	const now = $derived(clock.now);
	const sleep = $derived(kind === 'sleep' ? store.activeSleep : undefined);
	const feed = $derived(
		kind === 'feed' && store.activeFeed?.data.kind === 'breast' ? store.activeFeed : undefined
	);
	const tummy = $derived(kind === 'tummy' ? store.activeTummy : undefined);
	const tummyPaused = $derived(tummy?.data.pausedAt !== undefined);

	// --- Breastfeed ---------------------------------------------------------------

	const segs = $derived(feed?.data.kind === 'breast' ? feed.data.segments : []);
	const running = $derived(segs.find((x) => x.end === null));
	const lastSide = $derived<Side>(segs.at(-1)?.side ?? 'L');
</script>

{#if sleep}
	<LiveFrame
		kind="sleep"
		bg="bg-sleep-soft"
		glow="var(--c-night)"
		dot="size-2 animate-pulse rounded-full bg-[var(--c-night)]"
		since={t.live.sleep.since(time(sleep.start))}
		editStart={t.live.sleep.editStart(time(sleep.start))}
		elapsed={now - sleep.start}
		edit={t.live.sleep.edit}
		start={sleep.start}
		setStart={(v) => store.update(sleep.id, { start: Math.min(v, Date.now()) }, ['start'])}
		startLabel={t.live.sleep.fellAsleepAt}
		{stat}
		{href}
	>
		<LiveSleep {sleep} />
	</LiveFrame>
{:else if feed}
	<!-- One side at a time: the other side is a new feed from the ▶ side buttons or +. -->
	<LiveFrame
		kind="feed"
		bg="bg-feed-soft"
		glow="var(--c-feed)"
		resting={!running}
		dot={['size-2 rounded-full bg-[var(--feed)]', running && 'animate-pulse']}
		since={running
			? t.live.feed.sideSince(lastSide, time(feed.start))
			: t.live.pausedSince(time(feed.start))}
		editStart={t.live.feed.editStart(time(feed.start))}
		elapsed={segmentMs(segs, null, now)}
		edit={t.live.feed.edit}
		start={feed.start}
		setStart={(v) => store.setFeedStart(v)}
		startLabel={t.live.startedAt}
		{stat}
		{href}
	>
		<div class={['mt-4 flex gap-2', !store.canLog && 'hidden']}>
			<button class="btn-primary h-14 flex-1 text-[17px]" onclick={() => store.finishFeed()}
				>{t.feed.done}</button
			>
			<!-- a tap pauses it or carries on with the same side -->
			<button
				class={[
					'flex h-14 w-28 shrink-0 items-center justify-center gap-2 rounded-full text-[26px] font-semibold active:scale-95',
					running ? 'bg-[var(--feed)] text-accent-ink' : 'bg-card text-ink shadow-card'
				]}
				onclick={() => (running ? store.pauseFeed() : store.startSide(lastSide))}
				aria-label={running ? t.live.feed.pauseSide(lastSide) : t.live.feed.resumeSide(lastSide)}
			>
				{#if running}<Pause size={20} fill="currentColor" />{:else}<Play
						size={20}
						fill="currentColor"
					/>{/if}
				{lastSide === 'L' ? t.feed.leftShort : t.feed.rightShort}
			</button>
		</div>
	</LiveFrame>
{:else if tummy}
	<LiveFrame
		kind="tummy"
		bg="bg-tummy-soft"
		glow="var(--tummy)"
		resting={tummyPaused}
		dot={['size-2 rounded-full bg-[var(--tummy)]', !tummyPaused && 'animate-pulse']}
		since={tummyPaused
			? t.live.pausedSince(time(tummy.start))
			: t.live.tummy.since(time(tummy.start))}
		editStart={t.live.tummy.editStart(time(tummy.start))}
		elapsed={tummyMs(tummy, now)}
		edit={t.live.tummy.edit}
		start={tummy.start}
		setStart={(v) => store.update(tummy.id, { start: Math.min(v, Date.now()) }, ['start'])}
		startLabel={t.live.startedAt}
	>
		<p class="tnum mt-3 text-[13px]">
			<!-- rolling or crawling: no daily target, the time is just recorded -->
			{t.live.tummy.today(todayMin, targetMin)}
			{#if hint}<span class="text-muted">· {hint}</span>{/if}
		</p>
		<div class={['mt-3 flex gap-2', !store.canLog && 'hidden']}>
			<button
				class="btn-primary h-14 flex-1 text-[17px]"
				onclick={() => store.stopTummy(Date.now())}>{t.feed.done}</button
			>
			<button
				class={[
					'grid h-14 w-28 shrink-0 place-items-center rounded-full active:scale-95',
					tummyPaused ? 'bg-card text-ink shadow-card' : 'bg-[var(--tummy)] text-accent-ink'
				]}
				onclick={() => (tummyPaused ? store.resumeTummy(Date.now()) : store.pauseTummy(Date.now()))}
				aria-label={tummyPaused ? t.feed.resume : t.feed.pause}
			>
				{#if tummyPaused}<Play size={20} fill="currentColor" />{:else}<Pause
						size={20}
						fill="currentColor"
					/>{/if}
			</button>
		</div>
	</LiveFrame>
{/if}
