<script lang="ts">
	// Invite links land here. Signed-out and new users are handled by the
	// layout (Login, then Onboarding reads ?w=&c=). Users who already have a
	// workspace see this page.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';

	const sameWorkspace = $derived(page.url.searchParams.get('w') === store.workspaceId);
</script>

<div class="pt-10">
	<h1 class="text-[28px] leading-tight font-semibold tracking-tight">
		{sameWorkspace ? t.pages.join.sameTitle : t.pages.join.otherTitle}
	</h1>
	<p class="mt-3 text-muted">
		{sameWorkspace ? t.pages.join.sameText : t.pages.join.otherText}
	</p>
	<a class="btn-primary mt-8" href={resolve('/')}>{t.pages.join.continue}</a>
</div>
