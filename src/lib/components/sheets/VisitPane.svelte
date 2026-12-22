<script lang="ts">
	// Doctor visit: the day, what was said, and the weight and length if they
	// were measured (these also go to Growth). A plain record: no check-up schedule.
	import { cmTyped, gramsTyped } from '#lib/format.ts';
	import { numberFormatter, t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import TimeChips from '../ui/TimeChips.svelte';

	let { editing }: { editing: EventOf<'visit'> | null } = $props();

	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime());
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');
	// The fields keep what was typed (a comma must survive the next keystroke);
	// the numbers are read from them.
	// svelte-ignore state_referenced_locally
	let weightText = $state(editing?.data.weightG ? String(editing.data.weightG) : '');
	// svelte-ignore state_referenced_locally
	let lengthText = $state(
		editing?.data.lengthCm
			? numberFormatter({ useGrouping: false }).format(editing.data.lengthCm)
			: ''
	);
	const weightG = $derived(gramsTyped(weightText));
	const lengthCm = $derived(cmTyped(lengthText));
	// Typed in kilograms: say what will be saved.
	const weightAsKg = $derived(!!weightG && /[.,]/.test(weightText));

	function save() {
		const data = {
			...(weightG ? { weightG } : {}),
			...(lengthCm ? { lengthCm } : {})
		};
		const n = note.trim() || undefined;
		if (editing) store.edit(editing.id, { start, end: start, data, note: n });
		else {
			store.add({ type: 'visit', start, end: start, data, note: n });
			// Measured at the doctor's: the growth chart should know too.
			if (weightG || lengthCm)
				store.add({ type: 'growth', start, end: start, data }, { toast: false });
		}
		ui.close();
	}
</script>

<div class="space-y-4">
	<textarea
		class="min-h-28 w-full rounded-2xl border border-line bg-card p-4 text-[15px] outline-none focus:border-ink"
		placeholder={t.sheets.visit.notePlaceholder}
		bind:value={note}></textarea>

	<div class="rounded-3xl bg-card p-4 shadow-card">
		<label class="flex h-12 items-center justify-between gap-3 border-b border-line">
			<span class="text-muted"
				>{t.sheets.measure.weight} <span class="text-sm">· {t.sheets.measure.optional}</span></span
			>
			<span class="flex items-center gap-1">
				<input
					type="text"
					inputmode="decimal"
					class="w-24 bg-transparent text-right text-lg font-semibold outline-none"
					placeholder="—"
					bind:value={weightText}
				/>
				<span class="w-6 text-sm text-muted">g</span>
			</span>
		</label>
		<label class="flex h-12 items-center justify-between gap-3">
			<span class="text-muted"
				>{t.sheets.measure.length} <span class="text-sm">· {t.sheets.measure.optional}</span></span
			>
			<span class="flex items-center gap-1">
				<input
					type="text"
					inputmode="decimal"
					class="w-24 bg-transparent text-right text-lg font-semibold outline-none"
					placeholder="—"
					bind:value={lengthText}
				/>
				<span class="w-6 text-sm text-muted">cm</span>
			</span>
		</label>
	</div>
	{#if weightAsKg}
		<p class="tnum px-1 text-xs text-muted">{t.sheets.visit.weightSavedAs(weightG!)}</p>
	{/if}
	{#if !editing}
		<p class="px-1 text-xs text-muted">{t.sheets.visit.alsoGrowth}</p>
	{/if}

	<TimeChips bind:value={start} label={t.sheets.when} followNow={!editing} />
	<div class="sheet-save">
		<button class="btn-primary" onclick={save}>{t.common.save}</button>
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
