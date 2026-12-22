<script lang="ts">
	// Appearance and entries: light / night theme and which optional entry types are offered.
	import { chooseLang, currentLang, languages, t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventType } from '#lib/types.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ThemeCard from '#lib/components/ThemeCard.svelte';
	import Segmented from '#lib/components/ui/Segmented.svelte';

	const optional: EventType[] = [
		'meal',
		'vitaminD',
		'medicine',
		'bath',
		'temp',
		'growth',
		'visit',
		'note'
	];
	const label = (type: EventType) =>
		type === 'meal'
			? t.settings.appearance.meal
			: type === 'visit'
				? t.settings.appearance.visit
				: t.types[type];

	function toggleType(type: EventType) {
		const on = store.baby.enabledTypes;
		store.baby.enabledTypes = on.includes(type) ? on.filter((x) => x !== type) : [...on, type];
		store.saveProfile();
	}
</script>

<PageHeader title={t.settings.pages.appearance} />

<h2 class="mb-2 px-2 text-sm font-medium text-muted">{t.settings.appearance.look}</h2>
<ThemeCard />

<h2 class="mt-6 mb-2 px-2 text-sm font-medium text-muted">{t.language.title}</h2>
<div class="rounded-[28px] bg-card p-4 shadow-card">
	<Segmented bind:value={currentLang, chooseLang} options={languages} />
</div>
<p class="mt-2 px-3 text-xs text-muted">{t.language.note}</p>

{#if store.canManage}
	<h2 class="mt-6 mb-2 px-2 text-sm font-medium text-muted">{t.settings.appearance.types}</h2>
	<div class="rounded-[28px] bg-card p-2 shadow-card">
		{#each optional as type (type)}
			<label class="flex h-13 items-center justify-between border-b border-line px-3 last:border-0">
				<span>{label(type)}</span>
				<input
					type="checkbox"
					class="size-6 accent-[var(--ink)]"
					checked={store.baby.enabledTypes.includes(type)}
					onchange={() => toggleType(type)}
				/>
			</label>
		{/each}
	</div>
	<p class="mt-2 px-3 text-xs text-muted">{t.settings.appearance.typesNote}</p>
{/if}
