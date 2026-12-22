<script lang="ts">
	// The settings pages, help, the account and the disclaimer. Shown on Profile
	// and on /settings.
	import {
		AlarmClock,
		Baby,
		Bell,
		ChevronRight,
		CircleHelp,
		Download,
		LogOut,
		Palette,
		Users
	} from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n.ts';
	import { session } from '#lib/session.svelte.ts';
	import { store } from '#lib/store.svelte.ts';

	const groups = [
		[
			{ href: '/settings/profile', label: t.settings.pages.profile, icon: Baby },
			{ href: '/settings/feeding', label: t.settings.pages.feeding, icon: AlarmClock },
			{ href: '/settings/notifications', label: t.settings.pages.notifications, icon: Bell }
		],
		[
			{ href: '/settings/family', label: t.settings.pages.family, icon: Users },
			{ href: '/settings/appearance', label: t.settings.pages.appearance, icon: Palette },
			{ href: '/settings/data', label: t.settings.pages.data, icon: Download }
		],
		[{ href: '/settings/help', label: t.settings.pages.help, icon: CircleHelp }]
	] as const;

	// Settings that change what the family sees are the parents'; everyone has
	// their own notifications, look and help.
	const own = new Set(['/settings/notifications', '/settings/appearance', '/settings/help']);
	// The demo's role preview is switched on Family and sharing: it stays reachable to switch back.
	const shown = $derived(
		groups
			.map((links) =>
				links.filter(
					(l) =>
						store.canManage ||
						own.has(l.href) ||
						(store.mode === 'demo' && l.href === '/settings/family')
				)
			)
			.filter((links) => links.length)
	);
</script>

<div class="space-y-3">
	{#each shown as links, g (g)}
		<div class="overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
			{#each links as link (link.href)}
				<a
					href={resolve(link.href)}
					class="flex min-h-13 items-center gap-3 border-b border-line px-3 last:border-0 active:bg-card-2"
				>
					<link.icon size={20} strokeWidth={1.9} class="shrink-0" />
					<span class="flex-1 text-[16px]">{link.label}</span>
					<ChevronRight size={18} class="shrink-0 text-muted" />
				</a>
			{/each}
		</div>
	{/each}

	<div class="overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
		{#if session.user}
			<div class="border-b border-line px-3 py-3 text-sm">
				<div class="font-medium">{session.user.displayName}</div>
				<div class="truncate text-muted">{session.user.email}</div>
			</div>
			<button
				class="flex min-h-13 w-full items-center gap-3 px-3 text-left active:bg-card-2"
				onclick={() => session.signOut()}
			>
				<LogOut size={20} strokeWidth={1.9} />
				{t.settings.signOut}
			</button>
		{:else}
			<button
				class="flex min-h-13 w-full items-center gap-3 px-3 text-left font-medium active:bg-card-2"
				onclick={() => session.leaveDemo()}
			>
				<LogOut size={20} strokeWidth={1.9} />
				{t.settings.leaveDemo}
			</button>
		{/if}
	</div>

	<p class="px-2 text-xs leading-relaxed text-muted">{t.common.disclaimer}</p>
</div>
