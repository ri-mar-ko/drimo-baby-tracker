<script lang="ts">
	// Help and about: short answers that open on tap, the sources behind the
	// guidance, privacy in plain words, the disclaimer and the build.
	// Everything here describes what the code does (guidance/suggest.ts, cycle.ts,
	// feedSessions.ts, reminders.ts, firestore.rules); keep it in step with it.
	import {
		AlarmClock,
		Bell,
		BookOpen,
		ChevronDown,
		House,
		ShieldCheck,
		Smartphone,
		Users,
		WifiOff
	} from '@lucide/svelte';
	import { version } from '$app/env';
	import { resolve } from '$app/paths';
	import { dateFormatter, t } from '#lib/i18n.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { Snippet } from 'svelte';

	// The build's version is its build time (SvelteKit's default version.name).
	const built = /^\d{12,}$/.test(version)
		? dateFormatter({ dateStyle: 'short', timeStyle: 'short' }).format(Number(version))
		: version;

	type Part = { text: string; bold?: boolean; href?: string };
	/**
	 * A paragraph from the dictionary as pieces: **text** in bold, [text] a link
	 * to the next address in `links`.
	 */
	function parts(text: string, links: string[] = []): Part[] {
		let next = 0;
		return text
			.split(/(\*\*[^*]+\*\*|\[[^\]]+\])/)
			.filter(Boolean)
			.map((piece) =>
				piece.startsWith('**')
					? { text: piece.slice(2, -2), bold: true }
					: piece.startsWith('[')
						? { text: piece.slice(1, -1), href: links[next++] }
						: { text: piece }
			);
	}
</script>

{#snippet item(Icon: typeof House, title: string, body: Snippet)}
	<details class="group border-b border-line last:border-0">
		<summary
			class="flex min-h-13 cursor-pointer list-none items-center gap-3 rounded-2xl px-3 active:bg-card-2 [&::-webkit-details-marker]:hidden"
		>
			<Icon size={20} strokeWidth={1.9} class="shrink-0" />
			<span class="flex-1 text-[16px]">{title}</span>
			<ChevronDown
				size={18}
				class="shrink-0 text-muted transition-transform group-open:rotate-180"
			/>
		</summary>
		<div class="space-y-2 px-3 pt-1 pb-4 text-[15px] leading-snug">{@render body()}</div>
	</details>
{/snippet}

<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved by the caller, or a WHO page -->
{#snippet rich(text: string, links: string[] = [])}
	{#each parts(text, links) as part, i (i)}{#if part.bold}<b>{part.text}</b>{:else if part.href}<a
				href={part.href}
				target={part.href.startsWith('http') ? '_blank' : undefined}
				rel={part.href.startsWith('http') ? 'noopener noreferrer' : undefined}
				class="font-medium underline">{part.text}</a
			>{:else}{part.text}{/if}{/each}
{/snippet}
<!-- eslint-enable svelte/no-navigation-without-resolve -->

{#snippet howItWorks()}
	<p>{@render rich(t.help.howItWorks.home)}</p>
	<p>{@render rich(t.help.howItWorks.journal)}</p>
	<p>{@render rich(t.help.howItWorks.profile)}</p>
	<p class="text-muted">{t.help.howItWorks.swipe}</p>
{/snippet}

{#snippet whenToWake()}
	<p>{t.help.whenToWake.cycles}</p>
	<p>{@render rich(t.help.whenToWake.limit, [resolve('/settings/feeding')])}</p>
	<p>{@render rich(t.help.whenToWake.when)}</p>
	<p>{@render rich(t.help.whenToWake.learns(t.sleep.wokeSelf))}</p>
	<p>{t.help.whenToWake.newborn}</p>
	<p class="text-muted">{t.help.whenToWake.caution}</p>
{/snippet}

{#snippet sharing()}
	<p>{@render rich(t.help.sharing.invite, [resolve('/settings/family')])}</p>
	<p>{t.help.sharing.live}</p>
	<p>{@render rich(t.help.sharing.report)}</p>
{/snippet}

{#snippet notifications()}
	<p>{t.help.notifications.intro}</p>
	<ul class="list-disc space-y-1 pl-5">
		<li>{@render rich(t.help.notifications.wake)}</li>
		<li>{@render rich(t.help.notifications.feed)}</li>
		<li>{@render rich(t.help.notifications.timer)}</li>
	</ul>
	<p>{@render rich(t.help.notifications.setup, [resolve('/settings/notifications')])}</p>
{/snippet}

{#snippet install()}
	<p>{@render rich(t.help.install.steps)}</p>
	<p>{t.help.install.after}</p>
{/snippet}

{#snippet offline()}
	<p>{t.help.offline.body}</p>
{/snippet}

{#snippet sources()}
	<p class="text-muted">{t.help.sources.intro}</p>
	<ul class="list-disc space-y-1.5 pl-5">
		<li>{@render rich(t.help.sources.feed)}</li>
		<li>{@render rich(t.help.sources.sleep)}</li>
		<li>{@render rich(t.help.sources.diapers)}</li>
		<li>{@render rich(t.help.sources.tummy)}</li>
		<li>
			{@render rich(t.help.sources.growth, [
				'https://www.who.int/tools/child-growth-standards/standards/weight-for-age',
				'https://www.who.int/tools/child-growth-standards/standards/length-height-for-age',
				'https://www.who.int/tools/child-growth-standards/standards/head-circumference-for-age'
			])}
		</li>
	</ul>
{/snippet}

{#snippet privacy()}
	<p>{t.help.privacy.where}</p>
	<p>{@render rich(t.help.privacy.reportLink)}</p>
	<p>{t.help.privacy.account}</p>
	<p>{t.help.privacy.push}</p>
	<p>{@render rich(t.help.privacy.noAds)}</p>
	<p class="text-muted">{@render rich(t.help.privacy.demo, [resolve('/settings/data')])}</p>
{/snippet}

<PageHeader title={t.settings.pages.help} />

<div class="space-y-3">
	<div class="rounded-[28px] bg-card p-2 shadow-card">
		{@render item(House, t.help.titles.howItWorks, howItWorks)}
		{@render item(AlarmClock, t.help.titles.whenToWake, whenToWake)}
		{@render item(Users, t.help.titles.sharing, sharing)}
		{@render item(Bell, t.help.titles.notifications, notifications)}
		{@render item(Smartphone, t.help.titles.install, install)}
		{@render item(WifiOff, t.help.titles.offline, offline)}
	</div>

	<div class="rounded-[28px] bg-card p-2 shadow-card">
		{@render item(BookOpen, t.help.titles.sources, sources)}
		{@render item(ShieldCheck, t.help.titles.privacy, privacy)}
	</div>

	<p class="px-2 text-xs leading-relaxed text-muted">{t.common.disclaimer}</p>
	<p class="tnum px-2 text-xs text-muted">{t.help.version(built)}</p>
</div>

<svelte:head><title>{t.settings.pages.help}</title></svelte:head>
