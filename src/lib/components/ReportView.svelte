<script lang="ts" module>
	export type ReportTopic = 'feed' | 'sleep' | 'diaper' | 'growth' | 'notes';
</script>

<script lang="ts">
	// The report itself: the baby, then one card per topic, then the days. Laid
	// out from a Report (report.ts), so the same view serves the Report page
	// and a shared link, where it is drawn from a stored snapshot.
	import { ageDays, ageLabel, clockHour, duration, time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import {
		basisLabel,
		celsius,
		cm,
		dayShort,
		daysText,
		dec,
		dm,
		dmy,
		g,
		hours,
		pumpText,
		rangeLabel,
		signedG,
		stamp,
		vitaminDText,
		type Report
	} from '#lib/report.ts';
	import type { BabyProfile } from '#lib/types.ts';

	let {
		r,
		baby,
		nothing = false,
		topics
	}: {
		r: Report;
		baby: Pick<BabyProfile, 'name' | 'birthDate' | 'nightStartHour' | 'nightEndHour'>;
		/** Nothing logged at all yet: one explaining card instead of the sections. */
		nothing?: boolean;
		/** Only these topics; all of them when left out. */
		topics?: readonly ReportTopic[];
	} = $props();

	const has = (topic: ReportTopic) => !topics || topics.includes(topic);
	// "By day" shows only the shared topics: a 0 would read as "none", not "not shared".
	const cols = $derived({ feed: has('feed'), sleep: has('sleep'), diaper: has('diaper') });
	const colCount = $derived(Number(cols.feed) + Number(cols.sleep) + (cols.diaper ? 2 : 0));
	const birth = $derived.by(() => {
		const [y, m, d] = baby.birthDate.split('-').map(Number);
		return new Date(y, m - 1, d).getTime();
	});
	const age = $derived(ageLabel(ageDays(baby.birthDate, r.now)));
	const night = $derived(`${clockHour(baby.nightStartHour)} – ${clockHour(baby.nightEndHour)}`);
	const ml = (v: number) => `${Math.round(v)} ml`;
	const range = (s: { min: number; max: number }, f: (v: number) => string) =>
		s.min === s.max ? t.reportView.sameEveryDay : t.reportView.range(f(s.min), f(s.max));

	const swatch: Record<string, string> = {
		yellow: '#e9c13b',
		brown: '#9a6b3c',
		green: '#7c9a3c',
		meconium: '#2f2a22',
		pale: '#efe9d8',
		red: '#c2453b'
	};
</script>

{#snippet row(label: string, value: string, sub?: string)}
	<div class="row flex items-baseline justify-between gap-3 py-2.5">
		<dt class="text-[15px] text-muted">{label}</dt>
		<dd class="text-right">
			<div class="tnum text-[15px] font-semibold">{value}</div>
			{#if sub}<div class="tnum text-xs text-muted">{sub}</div>{/if}
		</dd>
	</div>
{/snippet}

{#snippet empty(text = t.reportView.noEntries)}
	<p class="py-2.5 text-[15px] text-muted">{text}</p>
{/snippet}

<div class="sections space-y-3">
	<section class="card wide rounded-[28px] bg-card p-5 shadow-card">
		<div class="text-[22px] leading-tight font-semibold tracking-tight">{baby.name}</div>
		<dl class="mt-2 space-y-0.5 text-[15px]">
			<div>
				<dt class="inline text-muted">{t.reportView.birthDate}</dt>
				<dd class="inline tnum">{dmy(birth)}</dd>
			</div>
			<div>
				<dt class="inline text-muted">{t.reportView.age}</dt>
				<dd class="inline">{age}</dd>
			</div>
			{#if !nothing}
				<div>
					<dt class="inline text-muted">{t.reportView.period}</dt>
					<dd class="inline tnum">{rangeLabel(r)} ({daysText(r)})</dd>
				</div>
			{/if}
		</dl>
		{#if !nothing}
			<p class="mt-3 text-xs text-muted">
				{t.reportView.created(dmy(r.now), time(r.now))}
				{basisLabel(r)}
			</p>
		{/if}
	</section>

	{#if nothing}
		<!-- a new family: what the report will hold, instead of eight empty sections -->
		<section class="rounded-[28px] bg-card p-5 shadow-card">
			<h2 class="text-[17px] font-semibold">{t.reportView.nothing.title}</h2>
			<p class="mt-1.5 text-[15px] leading-snug text-muted">
				{t.reportView.nothing.body}
			</p>
		</section>
	{:else}
		{#if has('feed')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.types.feed}</h2>
				<dl class="divide-y divide-line">
					{#if r.feed.perDay}
						{@render row(
							t.report.text.feedsPerDay,
							t.report.average(dec(r.feed.perDay.avg)),
							range(r.feed.perDay, String)
						)}
						{#if r.feed.breastMsPerDay}
							{@render row(
								t.report.text.breastPerDay,
								t.report.average(duration(r.feed.breastMsPerDay.avg)),
								range(r.feed.breastMsPerDay, duration)
							)}
						{/if}
						{#if r.feed.bottleMlPerDay}
							{@render row(
								t.report.text.bottlePerDay,
								t.report.average(ml(r.feed.bottleMlPerDay.avg)),
								range(r.feed.bottleMlPerDay, ml)
							)}
						{/if}
						{#if r.feed.avgGapMs !== null}
							{@render row(
								t.report.text.avgGap,
								duration(r.feed.avgGapMs),
								t.reportView.feed.gapFrom
							)}
						{/if}
						{#if r.feed.longestGap}
							{@render row(
								t.report.text.longestGap,
								duration(r.feed.longestGap.ms),
								`${stamp(r.feed.longestGap.from)} – ${time(r.feed.longestGap.to)}`
							)}
						{/if}
					{:else}
						{@render empty()}
					{/if}
					{#if r.feed.pump}
						{@render row(t.feed.pump, pumpText(r.feed.pump), t.reportView.feed.notAFeed)}
					{/if}
				</dl>
				<p class="mt-1 text-xs text-muted">
					{t.reportView.feed.topUp}
				</p>
			</section>
		{/if}

		{#if has('sleep')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.types.sleep}</h2>
				<dl class="divide-y divide-line">
					{#if r.sleep.perDay}
						{@render row(
							t.report.text.sleepPerDay,
							t.report.average(duration(r.sleep.perDay.avg)),
							range(r.sleep.perDay, duration)
						)}
						{@render row(
							t.reportView.sleep.night,
							t.report.average(duration(r.sleep.nightMs ?? 0)),
							night
						)}
						{@render row(t.reportView.sleep.day, t.report.average(duration(r.sleep.dayMs ?? 0)))}
					{/if}
					{#if r.sleep.longest}
						{@render row(
							t.report.text.longestSleep,
							duration(r.sleep.longest.ms),
							t.reportView.sleep.longestFrom(stamp(r.sleep.longest.start), r.sleep.longest.running)
						)}
					{/if}
					{#if !r.sleep.perDay && !r.sleep.longest}
						{@render empty()}
					{/if}
				</dl>
			</section>
		{/if}

		{#if has('diaper')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.reportView.diaper.title}</h2>
				<dl class="divide-y divide-line">
					{#if r.diaper.wet && r.diaper.dirty}
						{@render row(
							t.report.text.wetPerDay,
							t.report.average(dec(r.diaper.wet.avg)),
							range(r.diaper.wet, String)
						)}
						{@render row(
							t.report.text.dirtyPerDay,
							t.report.average(dec(r.diaper.dirty.avg)),
							range(r.diaper.dirty, String)
						)}
					{:else}
						{@render empty()}
					{/if}
				</dl>
				{#if r.diaper.colors.length}
					<div class="mt-2 mb-1 text-[13px] text-muted">{t.report.text.stoolColor}</div>
					<ul class="flex flex-wrap gap-2">
						{#each r.diaper.colors as c (c.color)}
							<li
								class={[
									'flex h-9 items-center gap-2 rounded-full bg-card-2 pr-3 pl-1.5 text-sm',
									c.flagged && 'ring-2 ring-ink'
								]}
							>
								<span
									class="swatch size-6 rounded-full border border-black/10 dark:border-white/20"
									style:background={swatch[c.color]}
								></span>
								{t.diaper.colors[c.color]} <b class="tnum">{c.count}×</b>
							</li>
						{/each}
					</ul>
					{#each r.diaper.colors.filter((c) => c.flagged) as c (c.color)}
						<p class="tnum mt-2 text-xs text-muted">
							<b class="font-semibold text-ink">{t.diaper.colors[c.color]}</b>:
							{c.times.map(stamp).join(', ')}
						</p>
					{/each}
					{#if r.diaper.colors.some((c) => c.flagged)}
						<p class="mt-1 text-xs text-muted">{t.reportView.diaper.flaggedOnHome}</p>
					{/if}
				{/if}
			</section>
		{/if}

		{#if has('growth')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.types.growth}</h2>
				<dl class="divide-y divide-line">
					{#if r.growth.latestWeight}
						{@render row(
							t.report.text.latestWeight,
							g(r.growth.latestWeight.g),
							dm(r.growth.latestWeight.t)
						)}
						{#if r.growth.perWeekG !== null && r.growth.perWeekSince !== null}
							{@render row(
								t.report.text.gain,
								t.reportView.growth.gainPerWeek(signedG(r.growth.perWeekG)),
								t.reportView.growth.gainSince(dm(r.growth.perWeekSince))
							)}
						{/if}
					{/if}
					{#if r.growth.birthWeightG}
						{@render row(t.report.text.birthWeight, g(r.growth.birthWeightG))}
					{/if}
					{#if r.growth.latestLength}
						{@render row(
							t.report.text.length,
							cm(r.growth.latestLength.cm),
							dm(r.growth.latestLength.t)
						)}
					{/if}
					{#if r.growth.latestHead}
						{@render row(t.report.text.head, cm(r.growth.latestHead.cm), dm(r.growth.latestHead.t))}
					{/if}
					{#if !r.growth.latestWeight && !r.growth.latestLength && !r.growth.latestHead}
						{@render empty(t.reportView.growth.noMeasurement)}
					{/if}
				</dl>
				{#if r.growth.inRange.length}
					<div class="mt-2 mb-1 text-[13px] text-muted">{t.reportView.growth.inPeriod}</div>
					<ul class="tnum text-sm">
						{#each r.growth.inRange as m (m.t)}
							<li class="flex justify-between gap-3 py-1">
								<span class="whitespace-nowrap text-muted">{stamp(m.t)}</span>
								<span class="text-right">
									{[
										m.weightG && g(m.weightG),
										m.lengthCm && cm(m.lengthCm),
										m.headCm && t.reportView.growth.head(cm(m.headCm))
									]
										.filter(Boolean)
										.join(' · ')}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/if}

		{#if has('notes')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.types.temp}</h2>
				{#if r.temps.length}
					<ul class="tnum divide-y divide-line text-[15px]">
						{#each r.temps as x (x.t)}
							<li class="flex justify-between gap-3 py-2">
								<span class="text-muted">{stamp(x.t)}</span>
								<span class="font-semibold">{celsius(x.celsius)}</span>
							</li>
						{/each}
					</ul>
				{:else}
					{@render empty(t.reportView.temp.none)}
				{/if}
			</section>
		{/if}

		{#if has('notes')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.reportView.vitaminMeds}</h2>
				<dl class="divide-y divide-line">
					{@render row(t.types.vitaminD, vitaminDText(r))}
					{#each r.medicines as m (m.name)}
						<div class="row py-2.5">
							<div class="flex items-baseline justify-between gap-3">
								<dt class="min-w-0 text-[15px] break-words text-muted">{m.name}</dt>
								<dd class="tnum shrink-0 text-[15px] font-semibold">{m.times.length}×</dd>
							</div>
							<ul class="tnum mt-0.5 text-xs text-muted">
								{#each m.times as x (x.t)}
									<li>{stamp(x.t)}{x.dose ? ` · ${x.dose}` : ''}</li>
								{/each}
							</ul>
						</div>
					{/each}
				</dl>
			</section>
		{/if}

		{#if has('notes')}
			<section class="card rounded-[28px] bg-card px-5 py-4 shadow-card">
				<h2 class="mb-1 text-[17px] font-semibold">{t.reportView.notes.title}</h2>
				{#if r.notes.length}
					<ul class="divide-y divide-line">
						{#each r.notes as x (x.t + x.label)}
							<li class="py-2">
								<div class="tnum text-xs text-muted">{stamp(x.t)} · {x.label}</div>
								<div class="text-[15px] whitespace-pre-line">{x.text}</div>
							</li>
						{/each}
					</ul>
				{:else}
					{@render empty(t.reportView.notes.none)}
				{/if}
			</section>
		{/if}

		{#if colCount}
			<section class="card wide rounded-[28px] bg-card px-3 py-4 shadow-card">
				<h2 class="mb-2 px-2 text-[17px] font-semibold">{t.reportView.days.title}</h2>
				<table class="tnum w-full text-[13px]">
					<thead>
						<tr class="text-[11px] text-muted">
							<th class="px-2 pb-1.5 text-left font-medium">{t.reportView.days.day}</th>
							{#if cols.feed}<th class="px-1 pb-1.5 text-right font-medium"
									>{t.reportView.days.feeds}</th
								>{/if}
							{#if cols.sleep}<th class="px-1 pb-1.5 text-right font-medium"
									>{t.reportView.days.sleepHours}</th
								>{/if}
							{#if cols.diaper}
								<th class="px-1 pb-1.5 text-right font-medium">{t.reportView.days.wet}</th>
								<th class="px-2 pb-1.5 text-right font-medium">{t.reportView.days.dirty}</th>
							{/if}
						</tr>
					</thead>
					<tbody>
						{#each r.days as d (d.day)}
							<tr class={['border-t border-line', !d.hasData && 'text-muted']}>
								<td class="px-2 py-1.5 whitespace-nowrap">
									{dayShort(d.day)}{#if d.partial}<span class="text-muted">*</span>{/if}
								</td>
								{#if d.hasData}
									{#if cols.feed}<td class="px-1 py-1.5 text-right">{d.feeds}</td>{/if}
									{#if cols.sleep}<td class="px-1 py-1.5 text-right">{hours(d.sleepMs)}</td>{/if}
									{#if cols.diaper}
										<td class="px-1 py-1.5 text-right">{d.wet}</td>
										<td class="px-2 py-1.5 text-right">{d.dirty}</td>
									{/if}
								{:else}
									<td class="px-2 py-1.5 text-right" colspan={colCount}>{t.report.text.dayEmpty}</td
									>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="mt-2 px-2 text-xs text-muted">* {t.reportView.days.todayUntil(time(r.now))}</p>
			</section>
		{/if}
	{/if}
</div>

<style>
	@media print {
		.sections {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 3mm;
		}
		.sections > :global(*) {
			margin: 0 !important;
		}
		.card {
			border: 1px solid var(--line);
			border-radius: 10px;
			box-shadow: none;
			break-inside: avoid;
			padding: 3mm 4mm;
		}
		.wide {
			grid-column: 1 / -1;
		}
		.row {
			padding-block: 1.5mm;
		}
		.swatch {
			print-color-adjust: exact;
		}
	}
</style>
