<script lang="ts">
	// The feeding card of Home: how long since the last feed (on a past day, how
	// many), the deadline for the next one, and the side and bottle buttons.
	import { duration, time } from '#lib/format.ts';
	import { feedToday } from '#lib/homeWidgets.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { Milk, Play, Plus } from '@lucide/svelte';
	import Widget from '../Widget.svelte';
	import { btn, onFeed, onFeedSoft, rail } from './buttons.ts';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let { card, home }: { card: CardBase; home: HomeDay } = $props();

	const plan = $derived(home.plan);
	// The latest feed was a top-up: the limit counts from the session start.
	const topUpFrom = $derived(
		store.lastFeed && store.feedAnchor !== null && store.feedAnchor < store.lastFeed.start
			? store.feedAnchor
			: null
	);
	const feeding = $derived(store.baby.feedingType);
	const lastBottleMl = $derived.by(() => {
		const e = store.live.find((x) => x.type === 'feed' && x.data.kind === 'bottle');
		return e?.type === 'feed' && e.data.kind === 'bottle' ? e.data.ml : null;
	});
	/** Opens the feed sheet on the bottle tab, the last amount filled in. */
	const openBottle = () => ui.open('feed', null, 'bottle');
	const amounts = $derived(
		feeding === 'formula'
			? t.widgets.feed.bottleAmount(home.sum.bottleMl)
			: feeding === 'mixed' && home.sum.bottleMl
				? t.widgets.feed.mixedAmount(duration(home.sum.breastMs), home.sum.bottleMl)
				: t.widgets.feed.breastAmount(duration(home.sum.breastMs))
	);
	const feedValue = $derived(
		home.blank
			? '—'
			: !home.isToday
				? `${home.sum.feeds}×`
				: store.lastFeed
					? t.widgets.ago(duration(home.now - store.lastFeed.start))
					: t.widgets.nothingYet
	);
	// Today's amounts sit beside the buttons; the grey line is the deadline (feedNote).
	const feedSub = $derived(
		home.blank
			? t.widgets.noEntries
			: !home.isToday
				? amounts
				: store.lastFeed
					? undefined
					: !store.canLog
						? t.widgets.noEntryToday
						: feeding === 'formula'
							? t.widgets.feed.bottleHint
							: t.widgets.feed.breastHint
	);
	const feedStat = $derived(
		home.isToday && store.lastFeed ? feedToday(home.sum, feeding) : undefined
	);
</script>

{#snippet feedNote()}
	{#if plan}
		{#if plan.late}
			<!-- overdue is the one line that gets colour -->
			<p class="-mx-2 rounded-[10px] bg-feed-soft px-2 py-1 text-ink">
				<b>{t.widgets.feed.timeToFeed}</b>
				<span class="text-ink/70">
					· {t.widgets.feed.limitWas(time(plan.latest))}{#if topUpFrom}
						· {t.widgets.feed.topUpFrom(time(topUpFrom))}{/if}</span
				>
			</p>
		{:else}
			<p>
				{t.widgets.feed.feedBy} <b>{time(plan.latest)}</b>
				· {t.widgets.inSpan(duration(plan.latest - home.now))}
				{#if topUpFrom}· {t.widgets.feed.topUpFrom(time(topUpFrom))}{/if}
			</p>
		{/if}
	{/if}
{/snippet}

{#snippet sideButton(side: 'L' | 'R')}
	{@const next = store.nextSide() === side}
	<button
		class={[
			btn,
			'min-w-0 flex-1 gap-1 text-[16px] active:scale-95',
			next ? ['bg-[var(--feed)] shadow-card', onFeed] : onFeedSoft
		]}
		aria-label={t.widgets.feed.startSide(side, next)}
		onclick={() => store.startSide(side)}
	>
		<Play size={14} fill="currentColor" />{side === 'L' ? t.feed.leftShort : t.feed.rightShort}
	</button>
{/snippet}

{#snippet feedActions()}
	<div class={rail}>
		{#if feeding !== 'formula'}
			{@render sideButton('L')}
			{@render sideButton('R')}
		{/if}
		{#if feeding !== 'breast'}
			<!-- one tap opens the bottle with the last amount, then Save -->
			<button
				class={[
					btn,
					'min-w-0 flex-1 gap-1.5 active:scale-95',
					feeding === 'formula' ? ['bg-[var(--feed)] shadow-card', onFeed] : onFeedSoft
				]}
				aria-label={t.widgets.feed.addBottle(lastBottleMl)}
				onclick={openBottle}
			>
				{#if feeding === 'formula'}
					<Plus size={17} strokeWidth={2.6} />{lastBottleMl
						? t.widgets.feed.bottleMl(lastBottleMl)
						: t.feed.bottle}
				{:else}
					<!-- beside the two side buttons there is room for the icon only -->
					<Milk size={19} />
				{/if}
			</button>
		{/if}
	</div>
{/snippet}

<Widget
	{...card}
	href={home.href('feed')}
	value={feedValue}
	sub={feedSub}
	stat={feedStat}
	bars={{ a: home.week.map((d) => d.feeds), color: 'var(--c-feed)' }}
	note={plan ? feedNote : undefined}
	actions={home.acting ? feedActions : undefined}
/>
