<script lang="ts">
	// The last 7 days as tiny bars, today (last)
	// lighter because it isn't over. Optional second series stacks on top.
	let {
		a,
		b,
		color,
		colorB,
		height = 18
	}: { a: number[]; b?: number[]; color: string; colorB?: string; height?: number } = $props();

	const max = $derived(Math.max(1e-9, ...a.map((v, i) => v + (b?.[i] ?? 0))));
	const pct = (v: number) => `${(v / max) * 100}%`;
</script>

<span class="flex items-end gap-[3px]" style:height="{height}px" aria-hidden="true">
	{#each a as v, i (i)}
		<span
			class={['flex h-full w-1 flex-col-reverse overflow-hidden rounded-full bg-card-2']}
			style:opacity={i === a.length - 1 ? 0.5 : 1}
		>
			<span class="w-full shrink-0" style:height={pct(v)} style:background={color}></span>
			{#if b}<span class="w-full shrink-0" style:height={pct(b[i])} style:background={colorB}
				></span>{/if}
		</span>
	{/each}
</span>
