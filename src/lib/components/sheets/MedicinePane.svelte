<script lang="ts">
	// Medicine log: the name (chips of the ones used before, or typed), an
	// optional dose as the parents write it, the time and a note. The app
	// never suggests a medicine or a dose.
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import NoteField from '../ui/NoteField.svelte';
	import TimeChips from '../ui/TimeChips.svelte';

	let { editing }: { editing: EventOf<'medicine'> | null } = $props();

	// A daily item ticked off on an earlier day opens filled in.
	// svelte-ignore state_referenced_locally
	const preset = editing?.data ?? ui.medicine;
	let name = $state(preset?.name ?? '');
	// svelte-ignore state_referenced_locally
	let dose = $state(editing?.data.dose ?? '');
	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime());
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');

	/** Names logged before, most recent first, each once. */
	const recent = $derived.by(() => {
		const seen: string[] = [];
		for (const e of store.live) {
			if (e.type !== 'medicine') continue;
			const n = e.data.name.trim();
			if (n && !seen.some((s) => s.toLowerCase() === n.toLowerCase())) seen.push(n);
			if (seen.length === 6) break;
		}
		return seen;
	});
	const picked = $derived(name.trim().toLowerCase());

	function save() {
		const trimmed = name.trim();
		if (!trimmed) return;
		const d = dose.trim();
		// `daily` ties the entry to its daily item: without it the item reads as not given.
		const data = {
			name: trimmed,
			...(d ? { dose: d } : {}),
			...(preset?.daily ? { daily: preset.daily } : {})
		};
		const n = note || undefined;
		if (editing) store.edit(editing.id, { start, end: start, data, note: n });
		else store.add({ type: 'medicine', start, end: start, data, note: n });
		ui.close();
	}
</script>

<div class="space-y-4">
	{#if recent.length}
		<div class="flex flex-wrap gap-2">
			{#each recent as r (r)}
				<button
					class={[
						'h-11 rounded-full px-4 text-sm font-medium',
						picked === r.toLowerCase() ? 'bg-ink text-bg' : 'bg-card shadow-card'
					]}
					aria-pressed={picked === r.toLowerCase()}
					onclick={() => (name = r)}>{r}</button
				>
			{/each}
		</div>
	{/if}

	<div class="space-y-2 rounded-3xl bg-card p-4 shadow-card">
		<label class="flex h-12 items-center gap-3 border-b border-line">
			<span class="w-20 shrink-0 text-muted">{t.sheets.medicine.name}</span>
			<input
				class="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:font-normal placeholder:text-muted"
				placeholder={t.sheets.medicine.namePlaceholder}
				autocapitalize="sentences"
				bind:value={name}
			/>
		</label>
		<label class="flex h-12 items-center gap-3">
			<span class="w-20 shrink-0 text-muted">{t.sheets.medicine.dose}</span>
			<input
				class="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:font-normal placeholder:text-muted"
				placeholder={t.sheets.medicine.dosePlaceholder}
				bind:value={dose}
			/>
		</label>
	</div>
	<p class="px-1 text-xs text-muted">
		{t.sheets.medicine.note}
	</p>

	<TimeChips bind:value={start} label={t.sheets.when} followNow={!editing} />
	<NoteField bind:value={note} />
	<div class="sheet-save">
		<button class="btn-primary" disabled={!name.trim()} onclick={save}>{t.common.save}</button>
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
</div>
