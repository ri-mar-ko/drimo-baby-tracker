<script lang="ts">
	// A card of label and value rows. Day view: "Now", what a tired parent opens
	// the page for. Week and month: "Usually", what the period says about a usual day.
	import type { Fact } from '#lib/dayDetail.ts';

	let { title, rows }: { title: string; rows: Fact[] } = $props();
</script>

{#if rows.length}
	<div class="rounded-[24px] bg-card px-4 shadow-card">
		<div class="pt-3.5 text-[13px] font-semibold text-muted">{title}</div>
		<div class="divide-y divide-line">
			{#each rows as r (r.label)}
				<div class="flex items-baseline justify-between gap-3 py-3">
					<span class="text-[14px] text-muted">{r.label}</span>
					<span class="tnum text-right text-[16px] font-semibold whitespace-nowrap">
						{r.value}{#if r.rest}<span class="ml-1.5 text-[13px] font-normal text-muted"
								>{r.rest}</span
							>{/if}
					</span>
				</div>
			{/each}
		</div>
	</div>
{/if}
