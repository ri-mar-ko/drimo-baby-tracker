<script lang="ts">
	import { clock } from '#lib/clock.svelte.ts';
	import { DAY, HOUR, MIN, clock as stopwatch, time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import NoteField from '../ui/NoteField.svelte';
	import Segmented from '../ui/Segmented.svelte';
	import TimeChips from '../ui/TimeChips.svelte';
	import TimeRing from '../ui/TimeRing.svelte';

	let { editing }: { editing: EventOf<'sleep'> | null } = $props();

	// svelte-ignore state_referenced_locally
	// On an earlier day there is nothing to time: it is logged afterwards.
	let mode = $state<'live' | 'later'>(editing || ui.pastDay ? 'later' : 'live');
	// A new entry ends now, or at this time on the earlier day being looked at;
	// the day can be changed under either time.
	// While a sleep runs, an earlier one ended before it began.
	// Whole minutes, so the length shown matches the two times.
	const defaultEnd =
		Math.floor(Math.min(ui.newTime(), store.activeSleep?.start ?? Infinity) / MIN) * MIN;
	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? defaultEnd - HOUR);
	// svelte-ignore state_referenced_locally
	let end = $state(editing?.end ?? defaultEnd);
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');
	// svelte-ignore state_referenced_locally
	let wokeBy = $state<'self' | 'us' | undefined>(editing?.data.wokeBy);
	let liveStart = $state(Date.now());

	const active = $derived(store.activeSleep);
	const now = $derived(clock.now);
	const reference = $derived(editing?.end ?? now);
	// Other sleeps around this one, wherever it has been moved to.
	const others = $derived(
		store.live
			.filter(
				(e) =>
					e.type === 'sleep' &&
					e.id !== editing?.id &&
					(e.end ?? now) > start - DAY &&
					e.start < end + DAY
			)
			// the running sleep counts up to now
			.map((e) => ({ start: e.start, end: e.end ?? now }))
	);
	const overlaps = $derived(others.some((o) => o.start < end && o.end > start));

	function saveLater() {
		const data = { ...(editing?.data ?? {}), wokeBy };
		if (editing) store.edit(editing.id, { start, end, data, note: note || undefined });
		else store.add({ type: 'sleep', start, end, data, note: note || undefined });
		ui.close();
	}
</script>

<div class="space-y-4">
	<!-- From the + grid also while a sleep runs: an earlier one that was missed can
	     still be logged. The pencil on the running card is only for that sleep. -->
	{#if !editing && (!active || ui.fromGrid)}
		<Segmented
			bind:value={mode}
			options={[
				{ value: 'live', label: t.common.live },
				{ value: 'later', label: t.common.logLater }
			]}
		/>
	{/if}

	{#if active && mode === 'live'}
		<!-- A running sleep is ended on its card on Home. Here it is only put
		     right: when it began ("Now" starts it again from zero, for a baby who
		     did not fall asleep after all), or thrown away. -->
		<div class="rounded-3xl bg-sleep-soft p-5 text-center">
			<div class="text-sm text-muted">{t.live.sleep.since(time(active.start))}</div>
			<div class="tnum mt-1 text-5xl font-semibold tracking-tight">
				{stopwatch(now - active.start)}
			</div>
		</div>
		<TimeChips
			bind:value={
				() => active.start, (v) => store.update(active.id, { start: Math.min(v, Date.now()) })
			}
			label={t.live.sleep.fellAsleepAt}
			running
		/>
		<button
			class="btn-ghost mx-auto"
			onclick={() => {
				store.discardActive(active.id);
				ui.close();
			}}
		>
			{t.common.discard}
		</button>
	{:else if mode === 'live'}
		<TimeChips bind:value={liveStart} label={t.sleep.fellAsleep} followNow />
		<button
			class="btn-primary h-16 text-lg"
			onclick={() => {
				store.startSleep(liveStart);
				ui.close();
			}}
		>
			{t.sleep.startNow}
		</button>
	{:else}
		<TimeRing bind:start bind:end {reference} {others} nudges={!editing && !ui.pastDay} />
		{#if overlaps}
			<p class="text-center text-sm text-feed">{t.sleep.overlap}</p>
		{/if}
		<div>
			<div class="mb-2 text-sm text-muted">{t.sleep.wokeQuestion}</div>
			<div class="flex gap-2">
				{#each [{ v: 'self', label: t.sleep.wokeSelf }, { v: 'us', label: t.sleep.wokeUs }] as const as o (o.v)}
					<button
						class={[
							'h-11 flex-1 rounded-full text-sm font-medium',
							wokeBy === o.v ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						onclick={() => (wokeBy = wokeBy === o.v ? undefined : o.v)}
					>
						{o.label}
					</button>
				{/each}
			</div>
		</div>
		<NoteField bind:value={note} />
		<div class="sheet-save">
			<button class="btn-primary" onclick={saveLater}>{t.common.save}</button>
		</div>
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
	{/if}
</div>
