<script lang="ts">
	// The one card with a story: numbers in a band, a sentence or two under it.
	// On the day view sleep has its own (the night, with its chart).
	import { MoveRight, TrendingDown, TrendingUp } from '@lucide/svelte';
	import type { Story } from '#lib/dayDetail.ts';
	import { t } from '#lib/i18n.ts';

	let { story }: { story: Story | null } = $props();
</script>

{#if story}
	<div class="rounded-[28px] bg-card p-5 shadow-card">
		<div class="flex items-baseline justify-between gap-2">
			<h3 class="text-[15px] font-semibold">{story.title}</h3>
			{#if story.hint}<span class="tnum text-[12px] text-muted">{story.hint}</span>{/if}
		</div>
		<!-- cells of the same width with a hairline between them; each number sizes
		     itself to its cell, so a long one stays on one line at 360 px -->
		<div
			class={[
				'mt-3 grid divide-x divide-ink/10 rounded-2xl bg-card-2',
				story.band.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
			]}
		>
			{#each story.band as b (b.label)}
				<div class="@container min-w-0 px-2.5 py-3 first:pl-3">
					<div
						class="tnum text-[length:clamp(13px,18cqi,18px)] leading-tight font-semibold tracking-tight whitespace-nowrap"
					>
						{b.value}
					</div>
					<div class="mt-0.5 text-[11px] leading-tight text-muted">{b.label}</div>
					{#if b.trend}
						<!-- the change against the period before, as on the tiles -->
						<div
							class="tnum mt-1.5 flex items-center gap-0.5 text-[11px] leading-[15px] font-semibold tracking-tight whitespace-nowrap"
						>
							<span
								class={b.trend.plain || b.trend.dir === 'same'
									? 'text-muted'
									: b.trend.dir === 'up'
										? 'text-up'
										: 'text-down'}
								aria-hidden="true"
							>
								{#if b.trend.dir === 'up'}<TrendingUp
										size={13}
										strokeWidth={2.6}
									/>{:else if b.trend.dir === 'down'}<TrendingDown
										size={13}
										strokeWidth={2.6}
									/>{:else}<MoveRight size={13} strokeWidth={2.2} />{/if}
							</span>
							<span class="sr-only"
								>{b.trend.dir === 'up'
									? t.overview.more
									: b.trend.dir === 'down'
										? t.overview.less
										: ''}</span
							>
							{b.trend.dir === 'same' ? t.overview.same : b.trend.amount}
						</div>
					{/if}
				</div>
			{/each}
		</div>
		{#each story.lines as line (line)}
			<p class="mt-3 text-[14px] leading-snug">{line}</p>
		{/each}
		{#if story.note}<p class="mt-2 text-[13px] leading-snug text-muted">{story.note}</p>{/if}
	</div>
{/if}
