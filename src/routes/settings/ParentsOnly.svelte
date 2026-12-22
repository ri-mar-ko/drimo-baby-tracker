<script lang="ts">
	// A settings page that only parents may use, opened by someone else (an old
	// link, the address typed in): say so and offer the way back, instead of a form
	// whose changes would be refused.
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n.ts';
	import { ROLE_LABEL } from '#lib/types.ts';
	import { store } from '#lib/store.svelte.ts';
</script>

<div class="rounded-[28px] bg-card p-5 shadow-card">
	<p class="text-[17px] font-semibold">{t.settings.parentsOnly.title}</p>
	<p class="mt-1 text-[15px] leading-snug text-muted">
		{t.settings.parentsOnly.body(ROLE_LABEL[store.role])}
	</p>
</div>
<button class="btn-primary mt-4" onclick={() => goto(resolve('/profile'), { replace: true })}>
	{t.settings.parentsOnly.back}
</button>
