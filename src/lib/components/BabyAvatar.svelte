<script lang="ts">
	// The baby's round bubble: a photo, an emoji (`emoji:🐣`) or else the initial,
	// on the accent colour. Decorative: the button around it carries the label.
	import { avatarEmoji } from '#lib/avatar.ts';

	let { name, size = 44, src }: { name: string; size?: number; src?: string | null } = $props();

	const emoji = $derived(avatarEmoji(src));
	// First character, not first UTF-16 unit (a name may start with an emoji).
	const initial = $derived(([...name.trim()][0] ?? '?').toUpperCase());
</script>

{#if src && !emoji}
	<img
		{src}
		alt=""
		class="shrink-0 rounded-full object-cover"
		style:width="{size}px"
		style:height="{size}px"
	/>
{:else}
	<span
		class={[
			'grid shrink-0 place-items-center rounded-full bg-accent leading-none select-none',
			!emoji && 'font-semibold text-accent-ink'
		]}
		style:width="{size}px"
		style:height="{size}px"
		style:font-size="{Math.round(size * (emoji ? 0.56 : 0.44))}px"
		aria-hidden="true">{emoji ?? initial}</span
	>
{/if}
