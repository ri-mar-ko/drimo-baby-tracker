<script lang="ts">
	// Home · Journal · Profile in the pill, the blue + apart from it. Detail
	// pages opened from Home's widgets keep Home lit.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { House, BookOpen, Plus } from '@lucide/svelte';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import Icon from './ui/Icon.svelte';

	const tabs = [
		{ href: '/', label: t.tabs.home, icon: House },
		{ href: '/journal', label: t.tabs.journal, icon: BookOpen },
		{ href: '/profile', label: t.tabs.profile, icon: null }
	] as const;
</script>

<!-- Own GPU layer: Chrome on Android can briefly drop backdrop-blur layers
     while sibling content animates (swipe between days). -->
<nav
	class="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[480px] transform-gpu items-center gap-3 px-4 pb-[max(env(safe-area-inset-bottom),1rem)] will-change-transform"
>
	<div
		class="flex min-w-0 flex-1 items-center gap-1 rounded-full border border-line bg-card/85 p-1.5 shadow-card backdrop-blur-xl"
	>
		{#each tabs as tab (tab.href)}
			{@const route = page.route.id ?? ''}
			{@const active =
				tab.href === '/'
					? route === '/' || route.startsWith('/overview')
					: route.startsWith(tab.href)}
			<a
				href={resolve(tab.href)}
				class={[
					'flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-full text-[12px] leading-[14px] font-medium transition-colors',
					active ? 'bg-ink text-bg' : 'text-muted'
				]}
				aria-current={active ? 'page' : undefined}
			>
				<span class="grid h-6 place-items-center">
					{#if tab.icon}
						<tab.icon size={19} strokeWidth={active ? 2.2 : 1.8} />
					{:else}
						<Icon name="baby" size={23} flat />
					{/if}
				</span>
				<span class="mt-0.5">{tab.label}</span>
			</a>
		{/each}
	</div>
	{#if store.canLog}<button
			onclick={() => ui.open('grid')}
			class="grid size-[60px] shrink-0 place-items-center rounded-full bg-[var(--fab)] text-[var(--fab-ink)] shadow-card transition-transform active:scale-95"
			aria-label={t.shell.addEntry}
		>
			<Plus size={28} strokeWidth={2.4} />
		</button>{/if}
</nav>
