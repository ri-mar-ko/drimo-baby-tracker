<script lang="ts">
	// Above the tab bar; while a sheet is open it moves to the top of the screen,
	// so it never covers the sheet's buttons (its Undo would undo the wrong thing).
	import { page } from '$app/state';
	import { fly } from 'svelte/transition';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';

	const overSheet = $derived(!!page.state.sheet);
</script>

{#if store.toast}
	{@const toast = store.toast}
	<div
		class={[
			'fixed inset-x-0 z-50 mx-auto flex w-fit max-w-[90%] items-center gap-4 rounded-full bg-ink py-2.5 pr-2.5 pl-5 text-sm text-bg shadow-card',
			overSheet ? 'top-[max(env(safe-area-inset-top),0.75rem)]' : 'bottom-28'
		]}
		transition:fly={{ y: overSheet ? -16 : 16, duration: 200 }}
		role="status"
	>
		<span>{toast.message}</span>
		{#if toast.undo}
			<button
				class="relative rounded-full bg-bg/15 px-3.5 py-1.5 font-semibold after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-['']"
				onclick={() => {
					toast.undo?.();
					store.toast = null;
				}}
			>
				{t.common.undo}
			</button>
		{/if}
	</div>
{/if}
