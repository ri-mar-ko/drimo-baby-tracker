<script lang="ts">
	// Growth, in the order of the other detail pages: the chosen measure (weight,
	// length or head) with its curve and the WHO bands, one card with what changed
	// since the measurement before, tiles for the other two measures, the list.
	// Percentiles need the sex in the profile (chronological age, see who.ts).
	import { ChevronDown, ChevronLeft, Info, Plus } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { clock } from '#lib/clock.svelte.ts';
	import { DAY, MIN, ageDays, dayLabel } from '#lib/format.ts';
	import {
		MEASURES,
		amount,
		growthStory,
		growthTile,
		pctOf,
		percentileExplained,
		pointsOf,
		type Measure
	} from '#lib/growthDetail.ts';
	import { numberFormatter, t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { curve, percentileText } from '#lib/guidance/who.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import WeightChart from '#lib/components/charts/WeightChart.svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import Doodle from '#lib/components/ui/Doodle.svelte';
	import Segmented from '#lib/components/ui/Segmented.svelte';

	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const entries = $derived(store.live.filter((e): e is EventOf<'growth'> => e.type === 'growth'));
	let kind = $state<Measure>('weight');
	let selected = $state<number | null>(null);
	let listOpen = $state(false);
	/** The "i" beside the percentile: what the number means. */
	let explain = $state(false);

	const sex = $derived(store.baby.sex);
	const birth = $derived.by(() => {
		const [y, m, d] = store.baby.birthDate.split('-').map(Number);
		return new Date(y, m - 1, d).getTime();
	});
	const who = $derived({ sex, birth });
	const measured = $derived(pointsOf(entries, kind));
	// The birth weight from the profile is the first point of the weight curve,
	// unless a weighing from that day is already there.
	const points = $derived.by(() => {
		const bw = store.baby.birthWeightG;
		if (kind !== 'weight' || !bw || measured.some((p) => p.t < birth + DAY)) return measured;
		return [{ t: birth, g: bw }, ...measured];
	});
	const shown = $derived(selected !== null ? points[selected] : points.at(-1));
	const shownPct = $derived(shown ? pctOf(who, kind, shown) : null);
	const reference = $derived(
		sex ? (p: number, t: number) => curve(sex, kind, p, (t - birth) / DAY) : undefined
	);
	const story = $derived(
		growthStory({
			...who,
			kind,
			points: measured,
			birthWeightG: store.baby.birthWeightG,
			ageDays: ageDays(store.baby.birthDate, now)
		})
	);
	// The two measures the hero does not show.
	const tiles = $derived(
		MEASURES.filter((m) => m.value !== kind).map((m) =>
			growthTile({ ...who, kind: m.value, points: pointsOf(entries, m.value) })
		)
	);
	const title = $derived(MEASURES.find((m) => m.value === kind)!.title);
	const grams = numberFormatter();
</script>

<header class="mb-4 flex items-center gap-2 pt-1">
	<a
		href={resolve('/')}
		class="-ml-2 grid size-11 place-items-center rounded-full text-muted"
		aria-label={t.growthPage.backHome}
	>
		<ChevronLeft size={24} />
	</a>
	<span class="grid size-10 place-items-center rounded-2xl bg-tummy-soft"
		><Doodle name="growth" size={32} /></span
	>
	<h1 class="text-[26px] leading-tight font-semibold tracking-tight">{t.types.growth}</h1>
</header>

<div class="space-y-3">
	{#if entries.length === 0}
		<!-- nothing measured yet: one card instead of an empty chart and four dashes -->
		<div class="rounded-[28px] bg-card p-5 shadow-card">
			<div class="text-xl leading-tight font-semibold tracking-tight">
				{t.growthPage.empty.title}
			</div>
			<p class="mt-1.5 text-[15px] leading-snug text-muted">
				{t.growthPage.empty.text(!!sex)}
			</p>
			{#if store.baby.birthWeightG}
				<p class="mt-3 text-[15px]">
					{t.growthPage.empty.birthWeight}
					<b class="tnum">{grams.format(store.baby.birthWeightG)} g</b>
				</p>
			{/if}
		</div>
	{:else}
		<Segmented
			bind:value={
				() => kind,
				(k) => {
					kind = k;
					selected = null;
				}
			}
			options={MEASURES}
		/>

		<!-- the chosen measure: the latest value (or the tapped one) and its curve -->
		<div class="rounded-[28px] bg-card p-5 shadow-card">
			<div class="tnum text-[34px] leading-tight font-semibold tracking-tight">
				{shown ? amount(kind, shown.g) : '—'}
			</div>
			<div class="text-sm text-muted first-letter:uppercase">
				{shown
					? `${dayLabel(shown.t)}${shown.t === birth && kind === 'weight' ? ` · ${t.growthPage.birthWeight}` : ''}`
					: t.growthPage.notMeasured(title)}
			</div>
			{#if shownPct !== null && sex}
				<!-- the percentile, and an "i" that says what it means -->
				<div class="mt-1 flex items-center gap-1">
					<span class="text-[15px] font-medium"
						>{t.growthPage.percentile(percentileText(shownPct))}</span
					>
					<button
						class={[
							'-my-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-card-2',
							explain ? 'text-ink' : 'text-muted'
						]}
						aria-label={t.growthPage.whatPercentile}
						aria-expanded={explain}
						onclick={() => (explain = !explain)}
					>
						<Info size={18} />
					</button>
				</div>
				{#if explain}
					<div class="mt-1 space-y-1.5 rounded-2xl bg-card-2 p-3 text-[14px] leading-snug">
						{#each percentileExplained(kind, sex, shownPct) as para, i (i)}
							<p class={i ? 'text-muted' : 'font-medium'}>{para}</p>
						{/each}
					</div>
				{/if}
			{/if}
			<div class="mt-4">
				<WeightChart
					{points}
					bind:selected
					{reference}
					unit={kind === 'weight' ? 'g' : 'cm'}
					label={t.growthPage.chartLabel(title)}
				/>
			</div>
			<p class="mt-2 text-[13px] leading-snug">
				{t.growthPage.curveNote}
			</p>
			{#if !sex}
				<p class="mt-2 text-[12px] leading-snug text-muted">
					{t.growthPage.addSex.before}
					<a href={resolve('/settings/profile')} class="font-medium text-ink underline"
						>{t.growthPage.addSex.link}</a
					>{t.growthPage.addSex.after}
				</p>
			{:else if points.length}
				<p class="mt-2 text-[12px] leading-snug text-muted">
					{t.growthPage.bands(sex)}
				</p>
			{/if}
		</div>

		<!-- what changed since the measurement before -->
		{#if story}
			<div class="rounded-[28px] bg-card p-5 shadow-card">
				<div class="flex items-baseline justify-between gap-2">
					<h3 class="text-[15px] font-semibold">{story.title}</h3>
					{#if story.hint}<span class="tnum text-[12px] text-muted">{story.hint}</span>{/if}
				</div>
				<div
					class={[
						'mt-3 grid gap-2 rounded-2xl bg-card-2 p-3',
						story.band.length === 3
							? 'grid-cols-[1.35fr_1fr_1fr]'
							: story.band.length === 2
								? 'grid-cols-2'
								: 'grid-cols-1'
					]}
				>
					{#each story.band as b (b.label)}
						<div>
							<div class="tnum text-lg leading-tight font-semibold whitespace-nowrap">
								{b.value}
							</div>
							<div class="text-[11px] leading-tight text-muted">{b.label}</div>
						</div>
					{/each}
				</div>
				{#each story.lines as line (line)}
					<p class="mt-3 text-[14px] leading-snug">{line}</p>
				{/each}
			</div>
		{/if}

		<!-- the other two measures -->
		<div class="grid grid-cols-2 gap-3">
			{#each tiles as tile (tile.label)}
				<div class="rounded-[24px] bg-card p-4 shadow-card">
					<div class="text-[13px] text-muted">{tile.label}</div>
					<div class="tnum mt-1 text-xl leading-tight font-semibold tracking-tight">
						{tile.value}
					</div>
					{#if tile.sub}<div class="mt-0.5 text-[12px] leading-snug text-muted">
							{tile.sub}
						</div>{/if}
					{#if tile.delta}<div class="tnum mt-1 text-[12px] leading-snug font-medium">
							{tile.delta}
						</div>{/if}
				</div>
			{/each}
		</div>
	{/if}

	<button class="btn-primary" onclick={() => ui.open('growth')}
		><Plus size={20} /> {t.growthPage.add}</button
	>

	<!-- the list, shut until asked for, as on the other detail pages -->
	{#if entries.length}
		<div class="overflow-hidden rounded-[28px] bg-card shadow-card">
			<button
				class="flex min-h-[52px] w-full items-center gap-2 px-4 text-left active:bg-card-2"
				aria-expanded={listOpen}
				onclick={() => (listOpen = !listOpen)}
			>
				<h3 class="flex-1 text-[15px] font-semibold">{t.growthPage.all}</h3>
				<span class="tnum text-[13px] text-muted">{entries.length}</span>
				<ChevronDown
					size={18}
					class={['shrink-0 text-muted transition-transform', listOpen && 'rotate-180']}
				/>
			</button>
			{#if listOpen}
				<ul class="px-2 pb-2">
					{#each entries as e (e.id)}
						<li><EventRow event={e} {now} showDate /></li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}

	<p class="px-2 text-xs leading-snug text-muted">
		{t.growthPage.footnote.firstDays}
		{#if !sex}
			{t.growthPage.footnote.gain}
		{/if}
		{t.growthPage.footnote.pediatrician}
	</p>
</div>

<svelte:head><title>{t.types.growth} · {store.baby.name}</title></svelte:head>
