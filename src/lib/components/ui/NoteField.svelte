<script lang="ts">
	import { t } from '#lib/i18n.ts';

	let { value = $bindable('') }: { value?: string } = $props();
	let open = $state(value.length > 0);
</script>

{#if open}
	<input
		class="h-12 w-full rounded-2xl border border-line bg-card px-4 text-[15px] outline-none placeholder:text-muted focus:border-ink"
		placeholder={t.common.notePlaceholder}
		bind:value
		{@attach (el) => {
			if (!value) el.focus();
		}}
	/>
{:else}
	<button class="h-11 text-sm font-medium text-muted" onclick={() => (open = true)}
		>{t.common.addNote}</button
	>
{/if}
