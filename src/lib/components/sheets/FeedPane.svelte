<script lang="ts">
	import { clock } from '#lib/clock.svelte.ts';
	import { MIN, clock as stopwatch, time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { segmentMs } from '#lib/stats.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf, FeedData, Side } from '#lib/types.ts';
	import { ui, type FeedTab } from '#lib/ui.svelte.ts';
	import DurationPicker from '../ui/DurationPicker.svelte';
	import NoteField from '../ui/NoteField.svelte';
	import Segmented from '../ui/Segmented.svelte';
	import TimeChips from '../ui/TimeChips.svelte';

	let { editing }: { editing: EventOf<'feed'> | null } = $props();

	const lastOf = <K extends 'bottle' | 'pump'>(kind: K) =>
		store.live.find((e) => e.type === 'feed' && e.data.kind === kind)?.data as
			Extract<FeedData, { kind: K }> | undefined;
	const lastBottle = lastOf('bottle');
	const lastPump = lastOf('pump');

	// svelte-ignore state_referenced_locally
	const ed = editing?.data;
	// A new feed: the tab asked for (Home's bottle button), else what the family mostly gives.
	let tab = $state<FeedTab>(
		ed?.kind ?? ui.feedTab ?? (store.baby.feedingType === 'formula' ? 'bottle' : 'breast')
	);
	// On an earlier day there is nothing to time: it is logged afterwards.
	// svelte-ignore state_referenced_locally
	let mode = $state<'live' | 'later'>(editing || ui.pastDay ? 'later' : 'live');
	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime());
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');

	// Breast, logged afterwards
	const segMin = (side: Side) =>
		ed?.kind === 'breast' ? Math.round(segmentMs(ed.segments, side, Date.now()) / MIN) : 0;
	let sides = $state<'L' | 'R' | 'both'>(
		ed?.kind === 'breast'
			? segMin('L') && segMin('R')
				? 'both'
				: segMin('R')
					? 'R'
					: 'L'
			: store.nextSide()
	);
	let leftMin = $state(segMin('L') || 12);
	let rightMin = $state(segMin('R') || 10);
	// What the form showed on open: unchanged sides/minutes keep the real segments.
	// svelte-ignore state_referenced_locally
	const opened = { sides, leftMin, rightMin, start };
	const sideOrder: Side[] =
		ed?.kind === 'breast' ? [...new Set(ed.segments.map((s) => s.side))] : ['L', 'R'];
	let editingSide = $state<Side>('L');

	// Bottle: a new one starts from the last amount and milk.
	let ml = $state(ed?.kind === 'bottle' ? ed.ml : (lastBottle?.ml ?? 90));
	let milk = $state<'breast' | 'formula'>(
		ed?.kind === 'bottle'
			? ed.milk
			: (lastBottle?.milk ?? (store.baby.feedingType === 'breast' ? 'breast' : 'formula'))
	);

	// Pumping: not a feed, so saving it never moves the feed limit.
	let pumpMl = $state(ed?.kind === 'pump' ? ed.ml : (lastPump?.ml ?? 60));
	let pumpSide = $state<Side | 'both' | undefined>(ed?.kind === 'pump' ? ed.side : undefined);

	const now = $derived(clock.now);
	const active = $derived(store.activeFeed?.data.kind === 'breast' ? store.activeFeed : undefined);
	// While a breastfeed runs, the pane is its timer; the tabs show only when
	// another tab was asked for, or an earlier feed is being logged.
	// svelte-ignore state_referenced_locally
	const tabsAsked = !store.activeFeed || !!editing || tab !== 'breast';
	const showTabs = $derived(tabsAsked || mode === 'later');
	const activeSegs = $derived(active?.data.kind === 'breast' ? active.data.segments : []);
	const running = $derived(activeSegs.find((s) => s.end === null));
	const suggested = $derived(store.nextSide());

	const sidesUnchanged = $derived(
		sides === opened.sides && leftMin === opened.leftMin && rightMin === opened.rightMin
	);
	// Length as logged: recorded pauses count while the sides are untouched.
	const laterMs = $derived(
		editing?.end != null && ed?.kind === 'breast' && sidesUnchanged
			? editing.end - opened.start
			: ((sides === 'R' ? 0 : leftMin) + (sides === 'L' ? 0 : rightMin)) * MIN
	);

	function saveBreastLater() {
		if (editing && ed?.kind === 'breast' && editing.end !== null && sidesUnchanged) {
			// Only the note or the start changed: keep the recorded sides, order and
			// pauses (rebuilding would flip the next side), shifted to the new start.
			const shift = start - opened.start;
			const segments = ed.segments.map((s) => ({
				...s,
				start: s.start + shift,
				end: s.end === null ? null : s.end + shift
			}));
			const data = { kind: 'breast' as const, segments };
			store.edit(editing.id, { start, end: editing.end + shift, data, note: note || undefined });
			ui.close();
			return;
		}
		const segments = [];
		let t0 = start;
		const order: Side[] =
			sides === 'both' ? (sideOrder.length === 2 ? sideOrder : ['L', 'R']) : [sides];
		for (const side of order) {
			const len = (side === 'L' ? leftMin : rightMin) * MIN;
			segments.push({ side, start: t0, end: t0 + len });
			t0 += len;
		}
		const data = { kind: 'breast' as const, segments };
		if (editing) store.edit(editing.id, { start, end: t0, data, note: note || undefined });
		else store.add({ type: 'feed', start, end: t0, data, note: note || undefined });
		ui.close();
	}

	function saveAmount(data: FeedData) {
		if (editing) store.edit(editing.id, { start, end: start, data, note: note || undefined });
		else store.add({ type: 'feed', start, end: start, data, note: note || undefined });
		ui.close();
	}
	const saveBottle = () => saveAmount({ kind: 'bottle', ml, milk });
	const savePump = () =>
		saveAmount(
			pumpSide ? { kind: 'pump', ml: pumpMl, side: pumpSide } : { kind: 'pump', ml: pumpMl }
		);
</script>

{#snippet amount(value: number, set: (v: number) => void, quick: number[])}
	<div class="rounded-3xl bg-card p-5 text-center shadow-card">
		<div class="flex items-center justify-between">
			<button
				class="grid size-14 place-items-center rounded-full bg-card-2 text-2xl"
				aria-label={t.sheets.feed.less}
				onclick={() => set(Math.max(0, value - 10))}>−</button
			>
			<div>
				<span class="tnum text-5xl font-semibold">{value}</span><span class="text-lg text-muted">
					ml</span
				>
			</div>
			<button
				class="grid size-14 place-items-center rounded-full bg-card-2 text-2xl"
				aria-label={t.sheets.feed.more}
				onclick={() => set(value + 10)}>+</button
			>
		</div>
		<div class="mt-4 grid grid-cols-5 gap-1.5">
			{#each quick as v (v)}
				<button
					class={[
						'h-11 rounded-full text-sm font-medium',
						value === v ? 'bg-ink text-bg' : 'bg-card-2'
					]}
					onclick={() => set(v)}>{v}</button
				>
			{/each}
		</div>
	</div>
{/snippet}

<div class="space-y-4">
	{#if showTabs}
		<Segmented
			bind:value={
				() => tab,
				(v) => {
					tab = v;
					// The start of a new breastfeed sits a length back; a bottle or pumping is now.
					if (!editing) start = ui.newTime();
				}
			}
			options={[
				{ value: 'breast', label: t.feed.breast },
				{ value: 'bottle', label: t.feed.bottle },
				{ value: 'pump', label: t.feed.pump }
			]}
		/>
	{/if}

	{#if tab === 'breast'}
		<!-- also while a feed runs: an earlier one that was missed can still be logged -->
		{#if !editing}
			<div class="flex justify-center">
				<div class="w-56">
					<Segmented
						bind:value={mode}
						options={[
							{ value: 'live', label: t.common.live },
							{ value: 'later', label: t.common.logLater }
						]}
					/>
				</div>
			</div>
		{/if}

		{#if mode === 'live' && !editing}
			<!-- live L/R timers -->
			<div class="grid grid-cols-2 gap-3">
				{#each ['L', 'R'] as const as side (side)}
					{@const ms = segmentMs(activeSegs, side, now)}
					{@const isRunning = running?.side === side}
					{@const isSuggested = !active && suggested === side}
					<button
						class={[
							'relative flex aspect-square flex-col items-center justify-center rounded-[32px] transition-all active:scale-[0.97]',
							isRunning ? 'bg-feed text-white shadow-card dark:text-bg' : 'bg-card shadow-card',
							isSuggested && 'ring-2 ring-feed ring-offset-2 ring-offset-bg'
						]}
						onclick={() => (isRunning ? store.pauseFeed() : store.startSide(side))}
					>
						{#if isSuggested}
							<span
								class="absolute top-3 rounded-full bg-feed-soft px-2.5 py-0.5 text-xs font-semibold text-feed"
							>
								{t.feed.startWith}
							</span>
						{/if}
						<span class="text-6xl font-semibold"
							>{side === 'L' ? t.feed.leftShort : t.feed.rightShort}</span
						>
						<span class={['text-sm', isRunning ? 'text-white/85 dark:text-bg/80' : 'text-muted']}>
							{side === 'L' ? t.feed.left : t.feed.right}
						</span>
						<span class="tnum mt-2 text-xl font-semibold">{stopwatch(ms)}</span>
						{#if isRunning}
							<span
								class="absolute right-4 bottom-4 size-2.5 animate-pulse rounded-full bg-white dark:bg-bg"
							></span>
						{/if}
					</button>
				{/each}
			</div>

			{#if active}
				<div class="text-center text-sm text-muted">
					{t.feed.total} <b class="tnum text-ink">{stopwatch(segmentMs(activeSegs, null, now))}</b>
					· {t.sheets.feed.since(time(active.start))}
				</div>
				<!-- Forgot to start the timer? Move the start back. -->
				<TimeChips
					bind:value={() => active.start, (v) => store.setFeedStart(v)}
					label={t.live.startedAt}
					running
				/>
				<div class="grid grid-cols-2 gap-3">
					<button
						class="h-14 rounded-full bg-card font-semibold shadow-card"
						onclick={() =>
							running ? store.pauseFeed() : store.startSide(activeSegs.at(-1)?.side ?? 'L')}
					>
						{running ? t.feed.pause : t.feed.resume}
					</button>
					<button
						class="btn-primary h-14"
						onclick={() => {
							store.finishFeed();
							ui.close();
						}}
					>
						{t.feed.done}
					</button>
				</div>
				<button
					class="btn-ghost mx-auto"
					onclick={() => {
						store.discardActive(active.id);
						ui.close();
					}}
				>
					{t.common.discard}
				</button>
			{:else}
				<p class="text-center text-sm text-muted">
					{t.sheets.feed.tapSide}
				</p>
			{/if}
		{:else}
			<!-- breast, logged afterwards -->
			<Segmented
				bind:value={sides}
				options={[
					{ value: 'L', label: t.feed.left },
					{ value: 'R', label: t.feed.right },
					{ value: 'both', label: t.feed.both }
				]}
			/>
			{#if sides === 'both'}
				<div class="grid grid-cols-2 gap-2">
					{#each ['L', 'R'] as const as side (side)}
						<button
							class={[
								'h-12 rounded-2xl text-sm font-medium',
								editingSide === side ? 'bg-ink text-bg' : 'bg-card shadow-card'
							]}
							onclick={() => (editingSide = side)}
						>
							{side === 'L' ? t.feed.left : t.feed.right} · {side === 'L' ? leftMin : rightMin} min
						</button>
					{/each}
				</div>
			{/if}
			{#key sides === 'both' ? editingSide : sides}
				{#if (sides === 'both' ? editingSide : sides) === 'L'}
					<DurationPicker bind:value={leftMin} max={Math.max(60, leftMin)} />
				{:else}
					<DurationPicker bind:value={rightMin} max={Math.max(60, rightMin)} />
				{/if}
			{/key}
			<TimeChips
				bind:value={start}
				label={t.common.start}
				end={start + laterMs}
				lasts={laterMs}
				followNow={!editing}
			/>
			<NoteField bind:value={note} />
			<!-- a feed of no minutes is not a feed, and would flip the side that is next -->
			<div class="sheet-save">
				<button class="btn-primary" disabled={laterMs < MIN} onclick={saveBreastLater}
					>{t.common.save}</button
				>
			</div>
		{/if}
	{:else if tab === 'bottle'}
		{@render amount(ml, (v) => (ml = v), [30, 60, 90, 120, 150])}
		<Segmented
			bind:value={milk}
			options={[
				{ value: 'breast', label: t.feed.breastMilk },
				{ value: 'formula', label: t.feed.formula }
			]}
		/>
		<TimeChips bind:value={start} label={t.common.start} followNow={!editing} />
		<NoteField bind:value={note} />
		<div class="sheet-save">
			<button class="btn-primary" disabled={ml < 1} onclick={saveBottle}>{t.common.save}</button>
		</div>
	{:else}
		<!-- pumping: amount, optionally which side -->
		{@render amount(pumpMl, (v) => (pumpMl = v), [30, 60, 90, 120, 150])}
		<div>
			<div class="mb-2 px-1 text-sm text-muted">{t.sheets.feed.pumpSide}</div>
			<div class="grid grid-cols-3 gap-2">
				{#each [{ v: 'L', label: t.feed.left }, { v: 'R', label: t.feed.right }, { v: 'both', label: t.feed.both }] as const as o (o.v)}
					<button
						class={[
							'h-11 rounded-full text-sm font-medium',
							pumpSide === o.v ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						aria-pressed={pumpSide === o.v}
						onclick={() => (pumpSide = pumpSide === o.v ? undefined : o.v)}>{o.label}</button
					>
				{/each}
			</div>
		</div>
		<TimeChips bind:value={start} label={t.common.start} followNow={!editing} />
		<NoteField bind:value={note} />
		<div class="sheet-save">
			<button class="btn-primary" disabled={pumpMl < 1} onclick={savePump}>{t.common.save}</button>
		</div>
		<p class="text-center text-xs text-muted">
			{t.sheets.feed.pumpNote}
		</p>
	{/if}

	{#if editing}
		<button
			class="btn-ghost mx-auto"
			onclick={() => {
				store.remove(editing.id);
				ui.close();
			}}
		>
			{t.common.delete}
		</button>
	{/if}
</div>
