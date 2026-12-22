<script lang="ts">
	// Report for the doctor: a factual, printable summary of the last 7 or 14 days.
	// The numbers come from report.ts; this page only lays them out.
	import { ChevronLeft, FileDown, Share2 } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { clock } from '#lib/clock.svelte.ts';
	import { MIN } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { buildReport, rangeLabel, reportText, type ReportLength } from '#lib/report.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import ReportView from '#lib/components/ReportView.svelte';
	import Segmented from '#lib/components/ui/Segmented.svelte';

	let length = $state<'7' | '14'>('7');
	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const r = $derived(
		buildReport({
			events: store.live,
			baby: store.baby,
			now,
			length: Number(length) as ReportLength
		})
	);
	/** Nothing logged at all yet (a new family): one explaining card instead of the sections. */
	const nothing = $derived(store.live.length === 0);
	// As PageHeader: back within the app, or to Profile (where the report is listed)
	// when the page was opened directly; never out of the app.
	function back() {
		if (ui.depth > 0) history.back();
		else goto(resolve('/profile'), { replace: true });
	}

	async function share() {
		const text = reportText(r, store.baby);
		if (navigator.share) {
			try {
				await navigator.share({ title: t.report.text.title(store.baby.name), text });
				return;
			} catch (e) {
				if (e instanceof DOMException && e.name === 'AbortError') return;
			}
		}
		try {
			await navigator.clipboard.writeText(text);
			store.showToast(t.pages.report.copied);
		} catch {
			store.showToast(t.pages.report.copyFailed);
		}
	}
</script>

<div class="report">
	<header class="mb-4 flex items-center gap-3 pt-1">
		<button
			class="grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-card print:hidden"
			onclick={back}
			aria-label={t.pages.report.back}
		>
			<ChevronLeft size={20} />
		</button>
		<h1 class="text-[26px] leading-tight font-semibold tracking-tight">{t.pages.report.title}</h1>
	</header>

	<div class={['mb-3 print:hidden', nothing && 'hidden']}>
		<Segmented
			bind:value={length}
			options={[
				{ value: '7', label: t.pages.report.days(7) },
				{ value: '14', label: t.pages.report.days(14) }
			]}
		/>
	</div>

	<ReportView {r} baby={store.baby} {nothing} />

	<p class="mt-4 px-2 text-[11px] leading-snug text-muted">{t.common.disclaimer}</p>

	<div
		class={[
			'sticky bottom-[max(env(safe-area-inset-bottom),1rem)] z-20 mt-4 flex gap-1.5 rounded-full border border-line bg-card/85 p-1.5 shadow-card backdrop-blur-xl print:hidden',
			nothing && 'hidden'
		]}
	>
		<button class="btn-primary flex-1" onclick={() => window.print()}>
			<FileDown size={20} />
			{t.pages.report.savePdf}
		</button>
		<button
			class="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-card-2 font-semibold transition-transform active:scale-[0.98]"
			onclick={share}
		>
			<Share2 size={20} />
			{t.pages.report.share}
		</button>
	</div>
</div>

<svelte:head>
	<title>{t.pages.report.title} · {store.baby.name} · {rangeLabel(r)}</title>
</svelte:head>

<style>
	@media print {
		@page {
			size: A4;
			margin: 12mm;
		}
		/* Only the report: no tab bar, sheets, toast or demo banner. */
		:global([data-theme] > :not(:has(.report))),
		:global(:has(> .report) > :not(.report)) {
			display: none !important;
		}
		:global(html),
		:global(body) {
			background: #fff !important;
		}
		/* Light colours even when the app is in its night theme. */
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
		/* Phone-sized type is large on A4: two columns, smaller, about two pages. */
		.report {
			zoom: 0.8;
		}
	}
</style>
