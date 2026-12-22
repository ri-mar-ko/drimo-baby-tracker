<script lang="ts">
	// Meal: a meal of solids. What was eaten (chips of foods logged before, or
	// typed), whether something was new, and how it went. A record only: the app
	// sets no amounts and gives no advice on what to offer.
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import NoteField from '../ui/NoteField.svelte';
	import TimeChips from '../ui/TimeChips.svelte';

	let { editing }: { editing: EventOf<'meal'> | null } = $props();

	// svelte-ignore state_referenced_locally
	let foods = $state(editing?.data.foods ?? '');
	// svelte-ignore state_referenced_locally
	let firstTime = $state(editing?.data.firstTime ?? false);
	// svelte-ignore state_referenced_locally
	let reaction = $state(editing?.data.reaction ?? '');
	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime());
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');

	const split = (s: string) =>
		s
			.split(',')
			.map((x) => x.trim())
			.filter(Boolean);
	const chosen = $derived(split(foods).map((f) => f.toLowerCase()));
	/** Foods logged before, most recent first, each once. */
	const known = $derived.by(() => {
		const seen: string[] = [];
		for (const e of store.live) {
			if (e.type !== 'meal') continue;
			for (const f of split(e.data.foods ?? ''))
				if (!seen.some((s) => s.toLowerCase() === f.toLowerCase())) seen.push(f);
			if (seen.length >= 12) break;
		}
		return seen.slice(0, 12);
	});
	function toggle(food: string) {
		const list = split(foods);
		const at = list.findIndex((f) => f.toLowerCase() === food.toLowerCase());
		if (at >= 0) list.splice(at, 1);
		else list.push(food);
		foods = list.join(', ');
	}

	function save() {
		const data = {
			...(foods.trim() ? { foods: split(foods).join(', ') } : {}),
			...(firstTime ? { firstTime: true } : {}),
			...(reaction.trim() ? { reaction: reaction.trim() } : {})
		};
		const n = note || undefined;
		if (editing) store.edit(editing.id, { start, end: start, data, note: n });
		else store.add({ type: 'meal', start, end: start, data, note: n });
		ui.close();
	}
</script>

<div class="space-y-4">
	{#if known.length}
		<div class="flex flex-wrap gap-2">
			{#each known as f (f)}
				{@const on = chosen.includes(f.toLowerCase())}
				<button
					class={[
						'h-11 rounded-full px-4 text-sm font-medium',
						on ? 'bg-ink text-bg' : 'bg-card shadow-card'
					]}
					aria-pressed={on}
					onclick={() => toggle(f)}>{f}</button
				>
			{/each}
		</div>
	{/if}

	<div class="rounded-3xl bg-card p-4 shadow-card">
		<label class="flex min-h-12 items-center gap-3 border-b border-line">
			<span class="w-20 shrink-0 text-muted">{t.sheets.meal.foods}</span>
			<input
				class="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:font-normal placeholder:text-muted"
				placeholder={t.sheets.meal.foodsPlaceholder}
				autocapitalize="none"
				bind:value={foods}
			/>
		</label>
		<label class="flex min-h-12 items-center justify-between gap-3 border-b border-line">
			<span
				>{t.sheets.meal.newFood}
				<span class="text-sm text-muted">· {t.sheets.meal.firstTime}</span></span
			>
			<input type="checkbox" class="size-6 accent-[var(--ink)]" bind:checked={firstTime} />
		</label>
		<label class="flex min-h-12 items-center gap-3">
			<span class="w-20 shrink-0 text-muted">{t.sheets.meal.reaction}</span>
			<input
				class="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted"
				placeholder={t.sheets.meal.reactionPlaceholder}
				bind:value={reaction}
			/>
		</label>
	</div>
	<p class="px-1 text-xs text-muted">
		{t.sheets.meal.note}
	</p>

	<TimeChips bind:value={start} label={t.sheets.when} followNow={!editing} />
	<NoteField bind:value={note} />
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
