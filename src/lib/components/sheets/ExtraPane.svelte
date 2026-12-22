<script lang="ts">
	// Optional event types: temperature, growth, note, bath, vitamin D.
	import { ageDays, gramsTyped } from '#lib/format.ts';
	import { numberFormatter, t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { BabyEvent, EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import NoteField from '../ui/NoteField.svelte';
	import TimeChips from '../ui/TimeChips.svelte';

	type Extra = 'temp' | 'growth' | 'note' | 'bath' | 'vitaminD';
	let { type, editing }: { type: Extra; editing: BabyEvent | null } = $props();

	// svelte-ignore state_referenced_locally
	const tempEd = editing?.type === 'temp' ? (editing as EventOf<'temp'>) : null;
	// svelte-ignore state_referenced_locally
	const growthEd = editing?.type === 'growth' ? (editing as EventOf<'growth'>) : null;

	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime());
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');
	let celsius = $state(tempEd?.data.celsius ?? 36.8);
	let weightG = $state<number | undefined>(growthEd?.data.weightG);
	let lengthCm = $state<number | undefined>(growthEd?.data.lengthCm);
	let headCm = $state<number | undefined>(growthEd?.data.headCm);

	function save() {
		const n = note || undefined;
		const base = { start, end: start, note: n };
		const event =
			type === 'temp'
				? { ...base, type, data: { celsius } }
				: type === 'growth'
					? // 3,45 typed into the grams field was meant in kilograms
						{ ...base, type, data: { weightG: gramsTyped(weightG), lengthCm, headCm } }
					: { ...base, type, data: {} };
		if (editing) store.edit(editing.id, event as Partial<BabyEvent>);
		else store.add(event as Parameters<typeof store.add>[0]);
		ui.close();
	}

	// Nothing to save yet: a note without text, a measurement without a number.
	const empty = $derived(
		type === 'note' ? !note.trim() : type === 'growth' ? !(weightG || lengthCm || headCm) : false
	);

	const fever = $derived(celsius >= 38);
	const oneDecimal = numberFormatter({ minimumFractionDigits: 1, maximumFractionDigits: 1 });
	// The urgent rule is for the first 3 months only (AAP); later it is the parents' call.
	const under3m = ageDays(store.baby.birthDate, Date.now()) < 91;
</script>

<div class="space-y-4">
	{#if type === 'temp'}
		<div class="rounded-3xl bg-card p-5 text-center shadow-card">
			<div class="flex items-center justify-between">
				<button
					class="grid size-14 place-items-center rounded-full bg-card-2 text-2xl"
					onclick={() => (celsius = Math.round((celsius - 0.1) * 10) / 10)}>−</button
				>
				<div class={fever && under3m ? 'text-feed' : ''}>
					<span class="tnum text-5xl font-semibold"
						>{oneDecimal.format(Number(celsius.toFixed(1)))}</span
					>
					<span class="text-lg text-muted"> °C</span>
				</div>
				<button
					class="grid size-14 place-items-center rounded-full bg-card-2 text-2xl"
					onclick={() => (celsius = Math.round((celsius + 0.1) * 10) / 10)}>+</button
				>
			</div>
			{#if fever}
				<p class="mt-3 text-sm">
					{under3m ? t.sheets.extra.feverUnder3Months : t.sheets.extra.fever}
				</p>
			{/if}
		</div>
	{:else if type === 'growth'}
		<div class="space-y-2 rounded-3xl bg-card p-4 shadow-card">
			{#each [['weight', 'g'], ['length', 'cm'], ['head', 'cm']] as const as [measure, unit], i (measure)}
				<label
					class="flex h-12 items-center justify-between gap-3 border-b border-line last:border-0"
				>
					<span class="text-muted">{t.sheets.measure[measure]}</span>
					<span class="flex items-center gap-1">
						{#if i === 0}
							<input
								type="number"
								inputmode="numeric"
								class="w-24 bg-transparent text-right text-lg font-semibold outline-none"
								bind:value={weightG}
								placeholder="—"
							/>
						{:else if i === 1}
							<input
								type="number"
								inputmode="decimal"
								class="w-24 bg-transparent text-right text-lg font-semibold outline-none"
								bind:value={lengthCm}
								placeholder="—"
							/>
						{:else}
							<input
								type="number"
								inputmode="decimal"
								class="w-24 bg-transparent text-right text-lg font-semibold outline-none"
								bind:value={headCm}
								placeholder="—"
							/>
						{/if}
						<span class="w-6 text-sm text-muted">{unit}</span>
					</span>
				</label>
			{/each}
		</div>
	{:else if type === 'note'}
		<textarea
			class="min-h-32 w-full rounded-2xl border border-line bg-card p-4 text-[15px] outline-none focus:border-ink"
			placeholder={t.sheets.extra.notePlaceholder}
			bind:value={note}></textarea>
	{/if}

	<TimeChips bind:value={start} label={t.sheets.when} followNow={!editing} />
	{#if type !== 'note'}<NoteField bind:value={note} />{/if}
	<div class="sheet-save">
		<button class="btn-primary" disabled={empty} onclick={save}>{t.common.save}</button>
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
