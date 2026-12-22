<script lang="ts">
	// Profile: the baby (photo, name, age), growth, the report for the doctor, the
	// current stage of the plan, and below them the settings and the account.
	import { numberFormatter, t } from '#lib/i18n.ts';
	import { ChevronRight, FileText, Pencil } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { clock } from '#lib/clock.svelte.ts';
	import { DAY, MIN, ageDays, ageOrdinal, startOfDay } from '#lib/format.ts';
	import { stageIndex, stageLines, stages } from '#lib/guidance/stages.ts';
	import { percentile, percentileText } from '#lib/guidance/who.ts';
	import { dmy, gainText, weeklyGain } from '#lib/report.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import BabyAvatar from '#lib/components/BabyAvatar.svelte';
	import SettingsMenu from '#lib/components/SettingsMenu.svelte';
	import StagePlan from '#lib/components/StagePlan.svelte';
	import WeightChart from '#lib/components/charts/WeightChart.svelte';
	import Doodle from '#lib/components/ui/Doodle.svelte';

	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const age = $derived(ageDays(store.baby.birthDate, now));
	const birth = $derived.by(() => {
		const [y, m, d] = store.baby.birthDate.split('-').map(Number);
		return new Date(y, m - 1, d).getTime();
	});

	const weights = $derived(
		store.live
			.filter((e): e is EventOf<'growth'> => e.type === 'growth' && !!e.data.weightG)
			.map((e) => ({ t: e.start, g: e.data.weightG! }))
			.sort((a, b) => a.t - b.t)
	);
	const last = $derived(weights.at(-1));
	const grams = numberFormatter();
	// The same 3-day minimum as Growth and the report (report.ts).
	const gain = $derived(weeklyGain(weights));
	const pct = $derived(
		last && store.baby.sex
			? // whole days of age, as WHO counts them: the hour of the weighing must not move it
				percentile(store.baby.sex, 'weight', Math.round((startOfDay(last.t) - birth) / DAY), last.g)
			: null
	);
	const growthSub = $derived(
		[gain ? gainText(gain) : null, pct !== null ? percentileText(pct) : null]
			.filter(Boolean)
			.join(' · ')
	);

	const stage = $derived(stageIndex({ ageDays: age, ...store.limit }));
	let planOpen = $state(false);
	const card = 'rounded-[24px] bg-card p-3 shadow-card';
</script>

<header class="flex flex-col items-center pt-3 pb-5 text-center">
	{#if store.canManage}
		<!-- the pencil says it opens the profile; only parents change it -->
		<a
			href={resolve('/settings/profile')}
			class="relative rounded-full ring-4 ring-card transition-transform active:scale-95"
			aria-label={t.pages.profile.editBaby}
		>
			<BabyAvatar name={store.baby.name} size={88} src={store.baby.avatar} />
			<span
				class="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-ink text-bg ring-4 ring-bg"
				><Pencil size={14} strokeWidth={2.2} /></span
			>
		</a>
	{:else}
		<span class="rounded-full ring-4 ring-card">
			<BabyAvatar name={store.baby.name} size={88} src={store.baby.avatar} />
		</span>
	{/if}
	<h1 class="mt-3 max-w-full truncate text-[32px] leading-[36px] font-semibold tracking-tight">
		{store.baby.name}
	</h1>
	<p class="tnum text-[14px] leading-[18px] text-muted">
		{ageOrdinal(age)} · {t.pages.profile.born(dmy(birth))}
	</p>
</header>

<div class="space-y-2.5">
	{#if store.baby.enabledTypes.includes('growth')}
		<a href={resolve('/overview/growth')} class={[card, 'block active:bg-card-2']}>
			<span class="flex items-center gap-2.5">
				<span class="grid size-8 shrink-0 place-items-center rounded-[10px] bg-tummy-soft"
					><Doodle name="growth" size={27} /></span
				>
				<span class="flex-1 text-[17px] leading-[22px] font-semibold">{t.types.growth}</span>
				<ChevronRight size={18} class="text-muted" />
			</span>
			<span class="mt-2 flex items-end justify-between gap-3">
				<span class="min-w-0">
					<span class="tnum block text-[22px] leading-[26px] font-semibold">
						{last
							? `${grams.format(last.g)} g`
							: store.baby.birthWeightG
								? `${grams.format(store.baby.birthWeightG)} g`
								: t.pages.profile.nothingYet}
					</span>
					<span class="tnum block text-[12px] leading-[16px] text-muted">
						{last ? growthSub || t.pages.profile.lastMeasurement : t.pages.profile.addFirst}
					</span>
				</span>
				{#if weights.length > 1}
					<span class="block w-28 shrink-0"><WeightChart points={weights} height={44} mini /></span>
				{/if}
			</span>
		</a>
	{/if}

	<a href={resolve('/report')} class={[card, 'flex items-center gap-3 active:bg-card-2']}>
		<span class="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"
			><FileText size={18} /></span
		>
		<span class="min-w-0 flex-1">
			<span class="block text-[17px] leading-[22px] font-semibold">{t.pages.profile.report}</span>
			<span class="block text-[12px] leading-[16px] text-muted">{t.pages.profile.reportText}</span>
		</span>
		<ChevronRight size={18} class="text-muted" />
	</a>

	<button
		class={[card, 'block w-full text-left active:bg-card-2']}
		onclick={() => (planOpen = true)}
	>
		<span class="flex items-start gap-2">
			<span class="min-w-0 flex-1">
				<span class="block text-[12px] leading-[16px] text-muted"
					>{t.pages.profile.stage(stage + 1, stages.length)} · {stages[stage].range}</span
				>
				<span class="block text-[17px] leading-[22px] font-semibold">{stages[stage].name}</span>
			</span>
			<ChevronRight size={18} class="mt-2 shrink-0 text-muted" />
		</span>
		{#each stageLines(stage, store.baby.sex, store.baby.feedingType).slice(0, 2) as line (line.text)}
			<span class="mt-1 block text-[14px] leading-[18px]">{line.text}</span>
		{/each}
		<span class="mt-1.5 block text-[12px] leading-[16px] text-muted"
			>{t.pages.profile.stageNote}</span
		>
	</button>
</div>

<h2 class="mt-6 mb-2 px-1 text-[14px] leading-[18px] font-semibold text-muted">
	{t.settings.title}
</h2>
<SettingsMenu />

<StagePlan open={planOpen} current={stage} onclose={() => (planOpen = false)} />
