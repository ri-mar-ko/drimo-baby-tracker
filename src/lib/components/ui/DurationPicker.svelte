<script lang="ts">
	// Duration in minutes: big readout, a draggable ruler that snaps to whole
	// minutes, preset chips and -1/+1 buttons.
	import { untrack } from 'svelte';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';

	let {
		value = $bindable(),
		max = 120,
		presets = [5, 10, 15, 20, 30, 45]
	}: { value: number; max?: number; presets?: number[] } = $props();

	const STEP = 12; // px per minute
	let ruler: HTMLDivElement | undefined = $state();
	let programmatic = false;

	function set(v: number, smooth = true) {
		value = Math.max(0, Math.min(max, v));
		if (ruler) {
			programmatic = true;
			ruler.scrollTo({ left: value * STEP, behavior: smooth ? 'smooth' : 'instant' });
			setTimeout(() => (programmatic = false), smooth ? 350 : 0);
		}
	}

	function onscroll() {
		if (!ruler || programmatic) return;
		const v = Math.max(0, Math.min(max, Math.round(ruler.scrollLeft / STEP)));
		if (v !== value) {
			value = v;
			tick();
		}
	}

	function init(node: HTMLDivElement) {
		ruler = node;
		// Placed once: read untracked, or every change of the value would re-run
		// this and snap the ruler under the finger.
		node.scrollLeft = untrack(() => value) * STEP;
	}

	// The value changed from outside (the end was set on the wheels): the ruler follows.
	$effect(() => {
		const v = Math.max(0, Math.min(max, value));
		if (!ruler || programmatic || Math.round(ruler.scrollLeft / STEP) === v) return;
		programmatic = true;
		ruler.scrollTo({ left: v * STEP, behavior: 'instant' });
		setTimeout(() => (programmatic = false), 0);
	});

	const ticks = $derived(Array.from({ length: max + 1 }, (_, i) => i));
</script>

<div class="rounded-3xl bg-card p-4 shadow-card">
	<div class="flex items-center justify-between">
		<button
			class="grid size-12 place-items-center rounded-full bg-card-2 text-xl font-semibold"
			onclick={() => set(value - 1)}
			aria-label={t.ui.durationPicker.minus}>−</button
		>
		<div class="text-center">
			<span class="tnum text-5xl font-semibold tracking-tight">{value}</span>
			<span class="text-lg text-muted"> min</span>
		</div>
		<button
			class="grid size-12 place-items-center rounded-full bg-card-2 text-xl font-semibold"
			onclick={() => set(value + 1)}
			aria-label={t.ui.durationPicker.plus}>+</button
		>
	</div>

	<div class="relative mt-3">
		<div
			class="pointer-events-none absolute top-0 left-1/2 z-10 h-10 w-[3px] -translate-x-1/2 rounded-full bg-accent"
		></div>
		<div
			class="no-scrollbar flex h-14 touch-pan-x snap-x snap-mandatory overflow-x-auto"
			{@attach init}
			{onscroll}
			role="slider"
			tabindex="0"
			aria-valuemin={0}
			aria-valuemax={max}
			aria-valuenow={value}
			aria-label={t.ui.durationPicker.slider}
			onkeydown={(e) => {
				if (e.key === 'ArrowRight') set(value + 1);
				if (e.key === 'ArrowLeft') set(value - 1);
			}}
		>
			<div class="shrink-0" style:width="calc(50% - {STEP / 2}px)"></div>
			{#each ticks as i (i)}
				<div class="relative flex shrink-0 snap-center justify-center" style:width="{STEP}px">
					<div
						class={['w-px rounded-full bg-muted/60', i % 5 === 0 ? 'h-7 bg-muted' : 'h-4']}
					></div>
					{#if i % 10 === 0}
						<span class="tnum absolute top-8 text-[10px] text-muted">{i}</span>
					{/if}
				</div>
			{/each}
			<div class="shrink-0" style:width="calc(50% - {STEP / 2}px)"></div>
		</div>
	</div>

	<div
		class="mt-2 grid gap-1.5"
		style:grid-template-columns="repeat({presets.length}, minmax(0, 1fr))"
	>
		{#each presets as p (p)}
			<button
				class={[
					'h-11 rounded-full text-sm font-medium transition-colors',
					value === p ? 'bg-ink text-bg' : 'bg-card-2'
				]}
				onclick={() => set(p)}
			>
				{p}
			</button>
		{/each}
	</div>
</div>
