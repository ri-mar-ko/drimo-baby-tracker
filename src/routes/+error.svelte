<script lang="ts">
	// Shown for an address the app doesn't have (an old link, a typo) and when a
	// page fails to open, instead of the framework's bare error page.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { t } from '#lib/i18n.ts';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="pt-16 text-center">
	<h1 class="text-[26px] leading-tight font-semibold tracking-tight">
		{missing ? t.pages.error.missingTitle : t.pages.error.failedTitle}
	</h1>
	<p class="mx-auto mt-3 max-w-[30ch] text-[15px] text-muted">
		{missing ? t.pages.error.missingText : t.pages.error.failedText}
	</p>
	<a class="btn-primary mt-8" href={resolve('/')}>{t.pages.error.home}</a>
</div>
