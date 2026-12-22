<script lang="ts">
	// A shared report: opens for anyone with the link, without an account. It is
	// a copy made when the link was created, not a view into the family's data.
	import { page } from '$app/state';
	import { dmy, rangeLabel } from '#lib/report.ts';
	import { time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { getShare, type SharedReport } from '#lib/shares.ts';
	import ReportView from '#lib/components/ReportView.svelte';

	const token = page.url.searchParams.get('t') ?? '';
	// failed: it couldn't be loaded (offline, a bad connection), which says
	// nothing about whether the link is still valid.
	let state = $state<{ share: SharedReport | null; failed?: boolean } | null>(null);
	function load() {
		state = null;
		getShare(token).then(
			(share) => (state = { share }),
			(e) => {
				console.error(e);
				state = { share: null, failed: true };
			}
		);
	}
	load();
</script>

<svelte:head>
	<title
		>{state?.share ? t.pages.shared.pageTitle(state.share.baby.name) : t.pages.shared.title}</title
	>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="report pb-8">
	{#if state === null}
		<div class="grid min-h-[60dvh] place-items-center">
			<div class="size-10 animate-spin rounded-full border-4 border-line border-t-accent"></div>
		</div>
	{:else if state.failed}
		<div class="pt-16 text-center">
			<h1 class="text-[26px] leading-tight font-semibold tracking-tight">
				{t.pages.shared.failedTitle}
			</h1>
			<p class="mx-auto mt-3 max-w-[30ch] text-[15px] text-muted">
				{t.pages.shared.failedText}
			</p>
			<button class="btn-primary mt-8" onclick={load}>{t.pages.shared.retry}</button>
		</div>
	{:else if !state.share}
		<div class="pt-16 text-center">
			<h1 class="text-[26px] leading-tight font-semibold tracking-tight">
				{t.pages.shared.goneTitle}
			</h1>
			<p class="mx-auto mt-3 max-w-[30ch] text-[15px] text-muted">
				{t.pages.shared.goneText}
			</p>
		</div>
	{:else}
		{@const s = state.share}
		<header class="mb-4 pt-2">
			<h1 class="text-[26px] leading-tight font-semibold tracking-tight">{t.pages.shared.title}</h1>
			<p class="tnum mt-1 text-sm text-muted">
				{rangeLabel(s.report)} · {t.pages.shared.stamp(
					dmy(s.createdAt),
					time(s.createdAt),
					dmy(s.expiresAt)
				)}
			</p>
		</header>
		<ReportView r={s.report} baby={s.baby} topics={s.topics} />
		<button class="btn-primary mt-4 print:hidden" onclick={() => window.print()}
			>{t.pages.shared.savePdf}</button
		>
		<p class="mt-3 px-2 text-center text-[11px] leading-snug text-muted print:hidden">
			{t.pages.shared.copyNote}
		</p>
	{/if}
</div>

<style>
	@media print {
		@page {
			size: A4;
			margin: 12mm;
		}
		:global([data-theme] > :not(:has(.report))),
		:global(:has(> .report) > :not(.report)) {
			display: none !important;
		}
		:global(html),
		:global(body) {
			background: #fff !important;
		}
		:global(html [data-theme]) {
			--bg: #fff;
			--card: #fff;
			--card-2: #f1f1f1;
			--ink: #000;
			--muted: #4a4a4a;
			--line: #d4d4d4;
			--shadow: none;
			color-scheme: light;
			min-height: 0;
		}
		:global(:has(> .report)) {
			max-width: none;
			min-height: 0;
			padding: 0;
		}
		.report {
			zoom: 0.8;
		}
	}
</style>
