<script module lang="ts">
	// The tiles: one kind, in two zones like the cards on Home. Above: label,
	// number, a grey line. Under a hairline: how it compares, the trend icon and the
	// amount on one line and what it is held against beneath. Each tile shares
	// its two rows with its neighbour (subgrid), so the hairlines and the
	// comparisons of one row sit on the same line whatever wraps above them.
	import { t } from '#lib/i18n.ts';

	// The word before what a tile's change is held against ("vs. last week"), on its own line.
	// (The language is fixed while the app runs, so this is made once.)
	const deltaRe = new RegExp(
		`^([↑↓→])\\s*(.*?)(?:\\s+(${t.overview.versusWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s.*))?$`
	);
</script>

<script lang="ts">
	import {
		ArrowLeft,
		ArrowRight,
		Equal,
		MoveRight,
		TrendingDown,
		TrendingUp
	} from '@lucide/svelte';
	import type { Tile } from '#lib/focusStats.ts';

	let { tiles }: { tiles: Tile[] } = $props();
</script>

<div class="grid grid-cols-2 gap-3">
	{#each tiles as tile (tile.label)}
		{@const m = tile.delta?.match(deltaRe)}
		<!-- a tile on its own takes the row -->
		<div
			class={[
				'row-span-2 grid grid-rows-subgrid gap-0 rounded-[24px] bg-card shadow-card',
				tiles.length === 1 && 'col-span-2'
			]}
		>
			<div class={['px-4 pt-4 pb-3.5', !tile.delta && !tile.foot && 'row-span-2']}>
				<div class="text-[13px] leading-[17px] text-muted">{tile.label}</div>
				<div class="tnum mt-1 text-[22px] leading-[26px] font-semibold tracking-tight">
					{tile.value}
				</div>
				{#if tile.sub}<div class="mt-1 text-[12px] leading-[16px] text-muted">
						{tile.sub}
					</div>{/if}
			</div>
			{#if tile.foot}
				<!-- which side got more: the arrow points to it -->
				<div class="border-t border-line px-4 pt-2.5 pb-3">
					<div class="tnum flex items-center gap-1.5 text-[14px] leading-[18px] font-semibold">
						<span class="text-muted" aria-hidden="true">
							{#if tile.foot.icon === 'left'}<ArrowLeft
									size={17}
									strokeWidth={2.4}
								/>{:else if tile.foot.icon === 'right'}<ArrowRight
									size={17}
									strokeWidth={2.4}
								/>{:else}<Equal size={17} strokeWidth={2.4} />{/if}
						</span>
						{tile.foot.amount}
					</div>
					<div class="mt-0.5 text-[11px] leading-[14px] text-muted">{tile.foot.against}</div>
				</div>
			{:else if tile.delta && m}
				<div class="border-t border-line px-4 pt-2.5 pb-3">
					<div class="tnum flex items-center gap-1.5 text-[14px] leading-[18px] font-semibold">
						<span
							class={tile.plain || m[1] === '→'
								? 'text-muted'
								: m[1] === '↑'
									? 'text-up'
									: 'text-down'}
							aria-hidden="true"
						>
							{#if m[1] === '↑'}<TrendingUp
									size={17}
									strokeWidth={2.6}
								/>{:else if m[1] === '↓'}<TrendingDown
									size={17}
									strokeWidth={2.6}
								/>{:else}<MoveRight size={17} strokeWidth={2.2} />{/if}
						</span>
						<span class="sr-only"
							>{m[1] === '↑' ? t.overview.more : m[1] === '↓' ? t.overview.less : ''}</span
						>
						{m[2]}
					</div>
					{#if m[3]}<div class="mt-0.5 text-[11px] leading-[14px] text-muted">{m[3]}</div>{/if}
				</div>
			{:else if tile.delta}
				<div class="tnum border-t border-line px-4 pt-2.5 pb-3 text-[12px] font-medium">
					{tile.delta}
				</div>
			{/if}
		</div>
	{/each}
</div>
