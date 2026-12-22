<script lang="ts">
	import { MIN, ageDays } from '#lib/format.ts';
	import { lookup, tummyGuide } from '#lib/guidance/tables.ts';
	import { t } from '#lib/i18n.ts';
	import { tummyMs } from '#lib/stats.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import DurationPicker from '../ui/DurationPicker.svelte';
	import NoteField from '../ui/NoteField.svelte';
	import TimeChips from '../ui/TimeChips.svelte';

	let { editing }: { editing: EventOf<'tummy'> | null } = $props();

	const age = ageDays(store.baby.birthDate, Date.now());
	const guide = lookup(tummyGuide, age);
	// svelte-ignore state_referenced_locally
	let minutes = $state(
		editing?.end ? Math.round(tummyMs(editing, editing.end) / MIN) : guide.presets[1]
	);
	// svelte-ignore state_referenced_locally
	const openedMinutes = minutes;
	// Unchanged minutes keep the entry as logged, recorded pauses included.
	const lengthMs = $derived(
		editing?.end && minutes === openedMinutes ? editing.end - editing.start : minutes * MIN
	);
	// A new entry just ended, until the start is moved.
	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime() - minutes * MIN);
	const end = $derived(start + lengthMs);
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');

	// A running session: fix its start, finish or throw it away.
	const active = $derived(editing ? undefined : store.activeTummy);

	function save() {
		if (editing) {
			const data = minutes === openedMinutes ? editing.data : {};
			store.edit(editing.id, { start, end, data, note: note || undefined });
		} else store.add({ type: 'tummy', start, end, data: {}, note: note || undefined });
		ui.close();
	}
</script>

{#if active}
	<div class="space-y-4">
		<TimeChips
			bind:value={
				() => active.start, (v) => store.update(active.id, { start: Math.min(v, Date.now()) })
			}
			label={t.live.startedAt}
			running
		/>
		<button
			class="btn-primary"
			onclick={() => {
				store.stopTummy(Date.now());
				ui.close();
			}}>{t.feed.done}</button
		>
		<button
			class="btn-ghost mx-auto"
			onclick={() => {
				store.discardActive(active.id);
				ui.close();
			}}
		>
			{t.common.discard}
		</button>
	</div>
{:else}
	<div class="space-y-4">
		<p class="px-1 text-sm text-muted">
			{#if store.baby.mobile}
				{t.sheets.tummy.mobile}
			{:else}
				{@const hint = t.sheets.tummy.ageHint(guide.hint)}
				{hint.before}<b class="text-ink">{hint.bold}</b>{hint.after}
			{/if}
		</p>
		<DurationPicker bind:value={minutes} max={Math.max(60, minutes)} presets={guide.presets} />
		<TimeChips
			bind:value={start}
			label={t.common.start}
			{end}
			lasts={lengthMs}
			followNow={!editing}
			onend={(e) => (minutes = Math.max(1, Math.round((e - start) / MIN)))}
		/>
		<NoteField bind:value={note} />
		<div class="sheet-save">
			<button class="btn-primary" disabled={minutes < 1} onclick={save}>{t.common.save}</button>
		</div>
		{#if age >= 91}
			<label class="flex min-h-12 items-center justify-between gap-3 px-1 text-sm">
				<span
					>{t.sheets.tummy.mobileToggle}
					<span class="text-muted">· {t.sheets.tummy.noTarget}</span></span
				>
				<input
					type="checkbox"
					class="size-6 accent-[var(--ink)]"
					checked={!!store.baby.mobile}
					onchange={(e) => {
						store.baby.mobile = e.currentTarget.checked;
						store.saveProfile();
					}}
				/>
			</label>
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
{/if}
