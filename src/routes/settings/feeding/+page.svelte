<script lang="ts">
	// Feeding and waking: the max feed gap behind the wake suggestion, and the night hours.
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import FeedWakeSettings from '#lib/components/FeedWakeSettings.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ParentsOnly from '../ParentsOnly.svelte';
</script>

<PageHeader title={t.settings.pages.feeding} />
{#if store.canManage}
	<FeedWakeSettings />
{:else}
	<ParentsOnly />
{/if}
