<script lang="ts">
	// Header of a drill-in page (settings, report): round back button and the title.
	// Back returns to where the page was opened from; opened directly (a cold start
	// on this URL), there is nothing in the app to return to, so it goes to Profile,
	// where these pages are listed.
	import { ChevronLeft } from '@lucide/svelte';
	import { t } from '#lib/i18n.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ui } from '#lib/ui.svelte.ts';

	let { title }: { title: string } = $props();

	function back() {
		if (ui.depth > 0) history.back();
		else goto(resolve('/profile'), { replace: true });
	}
</script>

<header class="mb-5 flex items-center gap-3 pt-1">
	<button
		class="grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-card"
		onclick={back}
		aria-label={t.shell.back}
	>
		<ChevronLeft size={20} />
	</button>
	<h1 class="min-w-0 truncate text-[26px] leading-tight font-semibold tracking-tight">{title}</h1>
</header>
