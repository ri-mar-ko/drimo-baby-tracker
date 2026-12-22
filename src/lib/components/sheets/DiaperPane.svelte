<script lang="ts">
	import { ageDays } from '#lib/format.ts';
	import { BLACK_STOOL_FROM_DAY } from '#lib/guidance/alerts.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf, PooColor } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { TriangleAlert } from '@lucide/svelte';
	import Icon from '../ui/Icon.svelte';
	import NoteField from '../ui/NoteField.svelte';
	import TimeChips from '../ui/TimeChips.svelte';

	let { editing }: { editing: EventOf<'diaper'> | null } = $props();

	// svelte-ignore state_referenced_locally
	let start = $state(editing?.start ?? ui.newTime());
	// svelte-ignore state_referenced_locally
	let note = $state(editing?.note ?? '');
	// svelte-ignore state_referenced_locally
	let color = $state<PooColor | undefined>(editing?.data.color);
	let showColor = $state(false);

	const colors: { value: PooColor; swatch: string }[] = [
		{ value: 'yellow', swatch: '#e9c13b' },
		{ value: 'brown', swatch: '#9a6b3c' },
		{ value: 'green', swatch: '#7c9a3c' },
		{ value: 'meconium', swatch: '#2f2a22' },
		{ value: 'pale', swatch: '#efe9d8' },
		{ value: 'red', swatch: '#c2453b' }
	];

	const options = [
		{ key: 'wet', wet: true, dirty: false, label: t.diaper.wet },
		{ key: 'dirty', wet: false, dirty: true, label: t.diaper.dirty },
		{ key: 'both', wet: true, dirty: true, label: t.diaper.both }
	] as const;

	// One tap saves (new entries). When editing, the tap updates the entry.
	function pick(wet: boolean, dirty: boolean) {
		const data = { wet, dirty, color: dirty ? color : undefined };
		if (editing) store.edit(editing.id, { start, end: start, data, note: note || undefined });
		else store.add({ type: 'diaper', start, end: start, data, note: note || undefined });
		ui.close();
	}

	const current = $derived(
		editing
			? editing.data.wet && editing.data.dirty
				? 'both'
				: editing.data.dirty
					? 'dirty'
					: 'wet'
			: null
	);
</script>

{#snippet warning()}
	<TriangleAlert size={16} class="mr-1.5 inline align-[-3px] text-feed" aria-hidden="true" />
{/snippet}

<div class="space-y-4">
	<TimeChips bind:value={start} label={t.sheets.when} followNow={!editing} />

	{#if showColor || color}
		<div>
			<div class="mb-2 text-sm text-muted">{t.diaper.color}</div>
			<div class="flex flex-wrap gap-2">
				{#each colors as c (c.value)}
					<button
						class={[
							'flex h-11 items-center gap-2 rounded-full pr-3.5 pl-2 text-sm',
							color === c.value ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						onclick={() => (color = color === c.value ? undefined : c.value)}
					>
						<span
							class="size-7 rounded-full border border-black/10 dark:border-white/20"
							style:background={c.swatch}
						></span>
						{t.diaper.colors[c.value]}
					</button>
				{/each}
			</div>
			{#if color === 'pale' || color === 'red'}
				<p class="mt-2 rounded-2xl bg-feed-soft p-3 text-sm">
					{@render warning()}{color === 'pale' ? t.sheets.diaper.pale : t.sheets.diaper.blood}
				</p>
			{/if}
			{#if color === 'meconium' && ageDays(store.baby.birthDate, start) >= BLACK_STOOL_FROM_DAY}
				<p class="mt-2 rounded-2xl bg-feed-soft p-3 text-sm">
					{@render warning()}{t.sheets.diaper.meconiumLate}
				</p>
			{/if}
		</div>
	{:else}
		<button class="h-11 text-sm font-medium text-muted" onclick={() => (showColor = true)}
			>+ {t.diaper.color.toLowerCase()}</button
		>
	{/if}

	<NoteField bind:value={note} />

	<div class="grid grid-cols-3 gap-3">
		{#each options as o (o.key)}
			<button
				class={[
					'flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-[28px] shadow-card transition-transform active:scale-95',
					current === o.key ? 'bg-diaper text-white dark:text-bg' : 'bg-card'
				]}
				onclick={() => pick(o.wet, o.dirty)}
			>
				<Icon name={o.key} size={44} />
				<span class="text-[15px] font-semibold">{o.label}</span>
			</button>
		{/each}
	</div>
	{#if !editing}
		<p class="text-center text-xs text-muted">
			{t.sheets.diaper.oneTap}
		</p>
	{:else}
		<!-- a new time, colour or note alone is saved here, without re-picking the type -->
		<div class="sheet-save">
			<button class="btn-primary" onclick={() => pick(editing.data.wet, editing.data.dirty)}
				>{t.common.save}</button
			>
		</div>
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
