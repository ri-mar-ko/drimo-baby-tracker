<script lang="ts">
	// The small icon in front of a line of the stage plan, by what the line is about.
	import { Baby, Carrot, Lightbulb, Milk, Moon, RefreshCw, Sun, Utensils } from '@lucide/svelte';
	import type { StageTopic } from '#lib/guidance/stages.ts';

	let { topic }: { topic: StageTopic } = $props();

	const icons: Record<StageTopic, typeof Milk> = {
		feed: Milk,
		sleep: Moon,
		awake: Sun,
		meals: Utensils,
		tip: Lightbulb,
		swaddle: Baby,
		solids: Carrot,
		cycle: RefreshCw
	};
	const Glyph = $derived(icons[topic]);
</script>

<Glyph size={15} class="mr-1.5 inline align-[-2px] text-muted" aria-hidden="true" />
