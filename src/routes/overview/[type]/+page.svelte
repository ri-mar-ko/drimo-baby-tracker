<script lang="ts">
	// Focused view for one event type: day / week / month, calendar picker,
	// swipe between periods, summary tiles and the matching entries. The cards
	// between the period picker and the entries are arranged per phone.
	import { ChevronLeft, ChevronRight, SlidersHorizontal } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { clock } from '#lib/clock.svelte.ts';
	import {
		DAY,
		MIN,
		ageDays,
		duration,
		shortDate,
		startOfDay,
		addDays,
		addMonths
	} from '#lib/format.ts';
	import {
		diaperRows,
		diaperTiles,
		feedRows,
		feedStory,
		feedTiles,
		nightStretchLine,
		sleepRows,
		sleepTiles
	} from '#lib/dayDetail.ts';
	import { focusStats } from '#lib/focusStats.ts';
	import { diaperPeriod, feedPeriod, sleepPeriod } from '#lib/periodDetail.ts';
	import { suggest } from '#lib/guidance/suggest.ts';
	import {
		diaperTargets,
		feedsPerDayFor,
		lookup,
		sleepPerDayH,
		tummyTargetMin
	} from '#lib/guidance/tables.ts';
	import { t } from '#lib/i18n.ts';
	import { focusQuery, focusTypes, periodRange, shiftPeriod, type Period } from '#lib/periods.ts';
	import { DAY_CHARTS, detailLayout, type SectionId } from '#lib/detailLayout.svelte.ts';
	import { store } from '#lib/store.svelte.ts';
	import { swipe } from '#lib/swipe.ts';
	import ArrangeSheet from '#lib/components/ArrangeSheet.svelte';
	import CalendarSheet from '#lib/components/CalendarSheet.svelte';
	import DayChart from '#lib/components/charts/DayChart.svelte';
	import SleepPattern from '#lib/components/charts/SleepPattern.svelte';
	import EntryTable from '#lib/components/EntryTable.svelte';
	import NightCard from '#lib/components/charts/NightCard.svelte';
	import RegularityChart from '#lib/components/charts/RegularityChart.svelte';
	import {
		NIGHT_FROM_DAYS,
		RHYTHM_SETTLES_DAYS,
		nightEnding,
		regularity
	} from '#lib/sleepNight.ts';
	import { napChange, nightVsAverage, usual } from '#lib/guidance/usual.ts';
	import Doodle from '#lib/components/ui/Doodle.svelte';
	import HeroCard from './HeroCard.svelte';
	import PeriodNav from './PeriodNav.svelte';
	import RowsCard from './RowsCard.svelte';
	import StoolColors from './StoolColors.svelte';
	import StoryCard from './StoryCard.svelte';
	import TileGrid from './TileGrid.svelte';
	import TypeChart from './TypeChart.svelte';
	import { sectionLabel } from './sections.ts';

	const meta = $derived(focusTypes.find((f) => f.slug === page.params.type) ?? focusTypes[0]);
	const period = $derived.by((): Period => {
		const p = page.url.searchParams.get('period');
		return p === 'day' || p === 'month' ? p : 'week';
	});
	const anchor = $derived.by(() => {
		const d = page.url.searchParams.get('date');
		const [y, m, dd] = (d ?? '').split('-').map(Number);
		const ms = d ? new Date(y, m - 1, dd).getTime() : NaN;
		return Number.isNaN(ms) ? startOfDay(Date.now()) : Math.min(ms, startOfDay(Date.now()));
	});

	function go(p: Period, a: number) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved path + query string
		goto(resolve('/overview/[type]', { type: meta.slug }) + focusQuery(p, a), {
			replace: true,
			reset: false
		});
	}

	// Minute resolution is plenty for summaries and avoids recomputing every second.
	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const today = $derived(startOfDay(now));
	const range = $derived(periodRange(period, anchor));
	const prev = $derived(periodRange(period, shiftPeriod(period, anchor, -1)));
	const canNext = $derived(range.to <= today);
	// The age in the period shown (its last day, or today), not today's age:
	// an older week is held against the targets the baby had then.
	const age = $derived(ageDays(store.baby.birthDate, Math.min(now, range.to - 1)));

	// Longer reference for comparisons: 7 days (day), 4 weeks (week), 3 months (month).
	const refDays = $derived.by(() => {
		const span = period === 'day' ? 7 : period === 'week' ? 28 : 0;
		if (span) return Array.from({ length: span }, (_, k) => addDays(range.from, k - span));
		const from = addMonths(range.from, -3);
		const out: number[] = [];
		for (let d = from; d < range.from; d = addDays(d, 1)) out.push(d);
		return out;
	});
	const events = $derived(
		store.live.filter(
			(e) => e.start < range.to && (e.end ?? now) >= Math.min(prev.from, refDays[0]) - DAY
		)
	);
	const stats = $derived(
		focusStats({
			type: meta.type,
			period,
			events,
			days: range.days,
			prevDays: prev.days,
			refDays,
			now,
			ageDays: age,
			nightStartHour: store.baby.nightStartHour,
			nightEndHour: store.baby.nightEndHour,
			mobile: !!store.baby.mobile
		})
	);
	const todayIndex = $derived(range.days.indexOf(today));
	const sums = $derived(stats.sums);

	let selectedDay = $state<number | null>(null);
	const selectedIdx = $derived(
		selectedDay === null
			? null
			: range.days.indexOf(selectedDay) >= 0
				? range.days.indexOf(selectedDay)
				: null
	);
	const bindSel = {
		get: () => selectedIdx,
		set: (v: number | null) => (selectedDay = v === null ? null : range.days[v])
	};

	const entries = $derived(
		store.live.filter((e) => e.type === meta.type && e.start >= range.from && e.start < range.to)
	);

	let calendarOpen = $state(false);
	const hasData = (d: number) =>
		store.live.some((e) => e.type === meta.type && e.start >= d && e.start < addDays(d, 1));

	const sleepBand = $derived(lookup(sleepPerDayH, age));
	const nightHours = $derived([store.baby.nightStartHour, store.baby.nightEndHour] as const);
	const napsChanged = $derived(
		meta.type === 'sleep' && period === 'day' && range.from === startOfDay(now)
			? napChange(store.live, now, ...nightHours)
			: null
	);
	const night = $derived(
		meta.type === 'sleep' && period === 'day'
			? nightEnding(store.live, range.from, now, store.baby.nightStartHour, store.baby.nightEndHour)
			: null
	);
	const reg = $derived(
		meta.type === 'sleep' && period !== 'day' ? regularity(store.live, range.days, now) : []
	);
	const feedBand = $derived(feedsPerDayFor(store.baby.feedingType, age));
	const diaperT = $derived(diaperTargets(age + 1));

	// --- the day view of Sleep, Feeding and Diapers ----------------------------------
	// Under the hero: "Now" (what is true right now), one card with a story,
	// a few tiles. Counted in dayDetail.ts; the week and month keep focusStats.
	const dayView = $derived(period === 'day' && meta.type !== 'tummy');
	const base = $derived({
		events: store.live,
		day: range.from,
		now,
		ageDays: age,
		...store.night
	});
	const nowRows = $derived.by(() => {
		if (!dayView || range.from !== today) return [];
		if (meta.type === 'sleep') {
			const last = store.lastEndedSleep;
			const u = usual({ events: store.live, now, ageDays: age, ...store.night });
			return sleepRows(base, {
				asleepSince: store.activeSleep?.start ?? null,
				last: last?.end ? { start: last.start, end: last.end } : null,
				around: u.asleepAround,
				sleepsFor: u.sleepsFor
			});
		}
		if (meta.type === 'feed') {
			const running = store.activeFeed?.data.kind === 'breast' ? store.activeFeed : null;
			return feedRows(base, {
				last: store.feedAnchor,
				runningSince: running?.start ?? null,
				nextSide:
					store.baby.feedingType === 'formula' || !store.lastBreastFeed ? null : store.nextSide(),
				// The same deadline as on Home and in the reminder.
				latest: suggest({
					ageDays: age,
					now,
					lastFeedStart: store.feedAnchor,
					sleepStart: store.activeSleep?.start ?? null,
					lastWake: null,
					...store.limit,
					cycleMin: store.cycle.minutes
				}).latest
			});
		}
		return diaperRows(base);
	});
	// The week and month in the same order: a story card and a few tiles, counted
	// in periodDetail.ts over the nights and days that are over.
	const periodDetail = $derived.by(() => {
		if (period === 'day' || meta.type === 'tummy') return null;
		const p = {
			events: store.live,
			days: range.days,
			prevDays: prev.days,
			now,
			ageDays: age,
			...store.night
		};
		return meta.type === 'sleep'
			? sleepPeriod(p)
			: meta.type === 'feed'
				? feedPeriod({ ...p, limit: store.limit })
				: diaperPeriod(p);
	});
	const story = $derived(
		!dayView
			? (periodDetail?.story ?? null)
			: meta.type === 'feed'
				? feedStory({ ...base, limit: store.limit, feedBand })
				: // the diaper day has no story card: its numbers are tiles, right under "Now"
					null
	);
	const nightLine = $derived(
		dayView && meta.type === 'sleep' && age >= NIGHT_FROM_DAYS ? nightStretchLine(base) : null
	);
	const allTiles = $derived(
		!dayView
			? // a baby too young for naps and nights keeps the plain sleep tiles
				periodDetail && (periodDetail.tiles.length || meta.type !== 'sleep')
				? periodDetail.tiles
				: stats.tiles
			: meta.type === 'sleep'
				? sleepTiles({ ...base, band: sleepBand })
				: meta.type === 'feed'
					? feedTiles(base)
					: diaperTiles({
							...base,
							sex: store.baby.sex,
							minWet: diaperT.wet,
							dirtyMatters: diaperT.dirty > 0
						})
	);
	// Once the baby rolls or crawls, tummy time has no daily target (as on Home).
	const tummyT = $derived(store.baby.mobile ? null : lookup(tummyTargetMin, age));
	/** "Open 12/11" (Slovak leaves the weekday out: it would need the accusative). */
	const openLabel = (d: number) => t.overview.openDay(shortDate(d));
	// Tiles with something under the hairline come first, so the two of a row are
	// the same kind: a pair with comparisons is one height, a pair without is lower.
	const tiles = $derived([
		...allTiles.filter((x) => x.delta || x.foot),
		...allTiles.filter((x) => !x.delta && !x.foot)
	]);

	// --- the cards and their order --------------------------------------------------
	// Each phone moves and hides its own cards (detailLayout). A card with nothing
	// to show today (no "Now" on an earlier day) keeps its place for when it has.
	const present = $derived<Record<SectionId, boolean>>({
		hero: true,
		now: period === 'day' && nowRows.length > 0,
		story: !!story,
		night: !!night && age >= NIGHT_FROM_DAYS,
		tiles: tiles.length > 0,
		colors: !!stats.colors?.length,
		chart: period !== 'day',
		usually: period !== 'day' && !!periodDetail?.rows.length,
		pattern: period !== 'day' && meta.type === 'sleep',
		stretch: period !== 'day' && !!periodDetail?.nightChart,
		regularity: period !== 'day' && meta.type === 'sleep',
		nursing: period !== 'day' && meta.type === 'feed'
	});
	const arrangeItems = $derived(
		detailLayout
			.order(meta.type, period)
			.filter((id) => present[id])
			.map((id) => ({
				id,
				label: sectionLabel(id, meta.type, story?.title ?? ''),
				hidden: detailLayout.isHidden(meta.type, period, id)
			}))
	);
	const sections = $derived(arrangeItems.filter((x) => !x.hidden).map((x) => x.id));
	let arranging = $state(false);
</script>

<!-- the selected day in the period shown; one from another period is not offered -->
{#snippet openDay()}
	{#if selectedIdx !== null}
		{@const sel = range.days[selectedIdx]}
		<button class="btn-primary h-12 text-[15px]" onclick={() => go('day', sel)}>
			<span>{openLabel(sel)}</span>
			<ChevronRight size={18} />
		</button>
	{/if}
{/snippet}

<!-- one card of the page, by its id; the order and what is hidden are this phone's -->
{#snippet section(id: SectionId)}
	{#if id === 'hero'}
		<HeroCard {stats} {period} type={meta.type} day={range.from} {events} {now} />
	{:else if id === 'now'}
		<RowsCard title={t.overview.now} rows={nowRows} />
	{:else if id === 'usually'}
		<RowsCard title={t.overview.usually} rows={periodDetail?.rows ?? []} />
	{:else if id === 'story'}
		<StoryCard {story} />
	{:else if id === 'night'}
		{#if night}
			<NightCard
				{night}
				extra={nightLine}
				compare={nightVsAverage(store.live, range.from, now, ...nightHours)}
			/>
			{#if napsChanged}
				<div class="rounded-[24px] bg-accent/25 p-3.5 text-[14px] leading-snug" role="status">
					<b>{t.overview.napsChanged.lead(napsChanged.to)}</b>
					{t.overview.napsChanged.rest(napsChanged.from)}
				</div>
			{/if}
		{/if}
	{:else if id === 'tiles'}
		<TileGrid {tiles} />
	{:else if id === 'colors'}
		<StoolColors colors={stats.colors} />
	{:else if id === 'chart'}
		<TypeChart
			type={meta.type}
			days={range.days}
			{todayIndex}
			{sums}
			{sleepBand}
			{feedBand}
			{diaperT}
			{tummyT}
			bind:selected={bindSel.get, bindSel.set}
		/>
	{:else if id === 'pattern'}
		<SleepPattern
			days={range.days}
			sleepsOn={(d) =>
				events.filter((e) => e.type === 'sleep' && e.start < addDays(d, 1) && (e.end ?? now) >= d)}
			{now}
			{todayIndex}
			nightStartHour={store.baby.nightStartHour}
			nightEndHour={store.baby.nightEndHour}
			detail={(i) =>
				t.overview.patternDetail(duration(sums[i].sleepMs), duration(sums[i].longestSleepMs))}
			bind:selected={bindSel.get, bindSel.set}
		/>
	{:else if id === 'stretch'}
		{#if periodDetail?.nightChart}
			{@const nc = periodDetail.nightChart}
			<DayChart
				title={t.overview.stretchChart.title}
				summary=""
				note={nc.note}
				days={range.days}
				{todayIndex}
				series={[
					{
						key: 'stretch',
						label: t.overview.stretchChart.series,
						color: 'var(--c-night)',
						values: nc.hours
					}
				]}
				yFormat={(v) => `${v} h`}
				refLine={{ value: nc.avgH, label: t.overview.stretchChart.average }}
				detail={(i) => nc.detail[i]}
				bind:selected={bindSel.get, bindSel.set}
			/>
		{/if}
	{:else if id === 'regularity'}
		<RegularityChart points={reg} {todayIndex} settling={age < RHYTHM_SETTLES_DAYS} />
	{:else if id === 'nursing'}
		<DayChart
			title={t.overview.nursingChart.title}
			summary=""
			note={t.overview.nursingChart.note}
			days={range.days}
			{todayIndex}
			series={[
				{
					key: 'breast',
					label: t.overview.nursingChart.series,
					color: 'var(--feed)',
					values: sums.map((s) => Math.round(s.breastMs / MIN))
				}
			]}
			yFormat={(v) => `${v}′`}
			detail={(i) => duration(sums[i].breastMs)}
			bind:selected={bindSel.get, bindSel.set}
		/>
	{/if}
{/snippet}

<header class="mb-4 flex items-center gap-2 pt-1">
	<a
		href={resolve('/')}
		class="-ml-2 grid size-11 place-items-center rounded-full text-muted"
		aria-label={t.overview.backHome}
	>
		<ChevronLeft size={24} />
	</a>
	<span class={['grid size-10 place-items-center rounded-2xl', meta.tint]}
		><Doodle name={meta.type} size={32} /></span
	>
	<h1 class="text-[26px] leading-tight font-semibold tracking-tight">{meta.title}</h1>
</header>

<div class="space-y-3">
	<PeriodNav {period} {anchor} {canNext} {go} oncalendar={() => (calendarOpen = true)} />

	<!-- the cards, swipeable; a chart is followed by "Open that day" unless
	     another chart comes right after it -->
	<div
		class="space-y-3"
		{@attach swipe({
			next: () => go(period, shiftPeriod(period, anchor, 1)),
			prev: () => go(period, shiftPeriod(period, anchor, -1)),
			canNext: () => canNext
		})}
	>
		{#each sections as id, i (id)}
			<div class="space-y-3">
				{@render section(id)}
				{#if DAY_CHARTS.includes(id) && !DAY_CHARTS.includes(sections[i + 1])}{@render openDay()}{/if}
			</div>
		{/each}
	</div>

	{#if arrangeItems.length > 1}
		<button
			class="mx-auto flex h-11 items-center gap-1.5 px-4 text-[14px] font-medium text-muted"
			onclick={() => (arranging = true)}
		>
			<SlidersHorizontal size={15} />{t.overview.arrange.edit}
		</button>
	{/if}

	<!-- all entries, one row each -->
	<EntryTable type={meta.type} {entries} {now} showDate={period !== 'day'} />
	<p class="px-2 text-center text-xs text-muted">
		{t.overview.swipeTip}
	</p>
</div>

{#if calendarOpen}
	<CalendarSheet
		open
		{period}
		value={anchor}
		{hasData}
		onselect={(d) => {
			calendarOpen = false;
			go(period, d);
		}}
		onclose={() => (calendarOpen = false)}
	/>
{/if}

<ArrangeSheet
	open={arranging}
	title={t.overview.arrange.title}
	note={period === 'day' ? t.overview.arrange.dayNote : t.overview.arrange.periodNote}
	items={arrangeItems}
	changed={detailLayout.changed(meta.type, period)}
	onmove={(ids) => detailLayout.move(meta.type, period, ids as SectionId[])}
	ontoggle={(id) => detailLayout.toggle(meta.type, period, id as SectionId)}
	onreset={() => detailLayout.reset(meta.type, period)}
	onclose={() => (arranging = false)}
/>

<svelte:head><title>{meta.title} · {store.baby.name}</title></svelte:head>
