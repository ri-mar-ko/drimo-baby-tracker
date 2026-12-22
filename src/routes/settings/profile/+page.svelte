<script lang="ts">
	// Baby profile: name, birth, weights, the current stage and what is recommended for the age.
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import AgeGuide from '#lib/components/AgeGuide.svelte';
	import BabyProfile from '#lib/components/BabyProfile.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ParentsOnly from '../ParentsOnly.svelte';
</script>

<PageHeader title={t.settings.pages.profile} />
{#if store.canManage}
	<BabyProfile />

	<h2 class="mt-6 mb-2 px-2 text-sm font-medium text-muted">{t.settings.profile.ageGuide}</h2>
	<AgeGuide />
{:else}
	<ParentsOnly />
{/if}
