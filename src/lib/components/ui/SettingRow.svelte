<script lang="ts">
	// A settings value as a row: label (and hint) left, value and chevron right; a tap edits it.
	import { ChevronRight } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		label,
		value,
		hint,
		last = false,
		preview,
		onclick
	}: {
		label: string;
		value: string;
		hint?: string;
		/** No divider under the last row of a card. */
		last?: boolean;
		/** Shown before the value, e.g. the baby's bubble. */
		preview?: Snippet;
		onclick: () => void;
	} = $props();
</script>

<button
	class={[
		'flex min-h-14 w-full items-center justify-between gap-3 px-3 py-2 text-left active:bg-card-2',
		!last && 'border-b border-line'
	]}
	{onclick}
>
	<span class="min-w-0">
		{label}
		{#if hint}<span class="block text-xs text-muted">{hint}</span>{/if}
	</span>
	<span class="flex shrink-0 items-center gap-1">
		{#if preview}<span class="mr-1.5">{@render preview()}</span>{/if}
		<b class="tnum font-semibold">{value}</b>
		<ChevronRight size={16} class="text-muted" />
	</span>
</button>
