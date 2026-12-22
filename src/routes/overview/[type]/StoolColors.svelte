<script module lang="ts">
	// The diapers card of stool colors: a swatch and a count for each color seen.
	const colorSwatch: Record<string, string> = {
		yellow: '#e9c13b',
		brown: '#9a6b3c',
		green: '#7c9a3c',
		meconium: '#2f2a22',
		pale: '#efe9d8',
		red: '#c2453b'
	};
</script>

<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import type { FocusStats } from '#lib/focusStats.ts';

	let { colors }: { colors: FocusStats['colors'] } = $props();
</script>

{#if colors?.length}
	<div class="rounded-[24px] bg-card p-4 shadow-card">
		<div class="mb-2 text-[13px] text-muted">{t.overview.stoolColor}</div>
		<div class="flex flex-wrap gap-2">
			{#each colors as c (c.color)}
				<span class="flex h-9 items-center gap-2 rounded-full bg-card-2 pr-3 pl-1.5 text-sm">
					<span
						class="size-6 rounded-full border border-black/10 dark:border-white/20"
						style:background={colorSwatch[c.color]}
					></span>
					{t.diaper.colors[c.color]} <b class="tnum">{c.count}×</b>
				</span>
			{/each}
		</div>
	</div>
{/if}
