<script lang="ts">
	// Waking to feed: the max gap from the start of a feed, by day and at
	// night, as two tiles as wide as the day and the night are long. A tile with
	// a pencil opens a sheet; the night has its own number only with 'Different at night'.
	// The limit never changes by itself. While the newborn limit applies (before
	// birth weight is back, or a low birth weight the pediatrician hasn't released)
	// it is at most 3 h whatever is chosen.
	import { ChevronRight, Moon, Pencil, Sun } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { ageDays } from '#lib/format.ts';
	import { pastNewborn, recommendedGapMin, stageIndex } from '#lib/guidance/stages.ts';
	import { t } from '#lib/i18n.ts';
	import { proposeNightHours } from '#lib/sleepNight.ts';
	import { store } from '#lib/store.svelte.ts';
	import BottomSheet from './ui/BottomSheet.svelte';

	type Sheet = 'day' | 'night' | 'hours';
	let sheet = $state<Sheet | null>(null);
	const titles: Record<Sheet, string> = {
		day: t.feedSettings.limit.sheetDay,
		night: t.feedSettings.limit.sheetNight,
		hours: t.feedSettings.limit.babyNight
	};
	// 1:30 to 5:00 in quarters of an hour, the range the limit has always had.
	const gapChips = Array.from({ length: 15 }, (_, i) => 90 + i * 15);
	const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
	const hh = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

	const age = $derived(ageDays(store.baby.birthDate, clock.now));
	const input = $derived({ ageDays: age, ...store.limit });
	const recommended = $derived(recommendedGapMin(input));
	const firstStage = $derived(stageIndex(input) === 0);
	// The newborn limit applies whatever is chosen, see suggest().
	const required = $derived(!pastNewborn(input));

	const on = $derived(required || store.baby.feedLimit !== 'off');
	const day = $derived(store.baby.maxFeedGapMin);
	/** 'same': as the day; 'none': no limit at night (stored as the daytime-only limit). */
	const night = $derived<'same' | 'none' | number>(
		!required && store.baby.feedLimit === 'day' ? 'none' : (store.baby.maxFeedGapNightMin ?? 'same')
	);
	const nightValue = $derived(night === 'same' ? day : night);
	const nightStart = $derived(store.baby.nightStartHour);
	const nightEnd = $derived(store.baby.nightEndHour);
	/** Hours from the morning to the start of the night; the tiles share the row in this ratio. */
	const dayLen = $derived((nightStart - nightEnd + 24) % 24);
	// While the newborn limit applies, a longer own number waits.
	const capped = (min: number) => (required ? Math.min(min, 180) : min);

	function toggle() {
		if (required) return;
		store.baby.feedLimit = on ? 'off' : 'all';
		store.saveProfile();
	}

	function setDay(min: number) {
		store.baby.maxFeedGapMin = min;
		store.saveProfile();
		sheet = null;
	}

	function setNight(v: 'same' | 'none' | number) {
		if (v === 'none') store.baby.feedLimit = 'day';
		else {
			store.baby.feedLimit = 'all';
			if (v === 'same') delete store.baby.maxFeedGapNightMin;
			else store.baby.maxFeedGapNightMin = v;
		}
		store.saveProfile();
		sheet = null;
	}

	// What the night had before 'Different at night' was switched off, for switching it back on.
	let lastNight: 'none' | number | null = null;
	function toggleNight() {
		if (night === 'same') setNight(lastNight ?? day);
		else {
			lastNight = night;
			setNight('same');
		}
	}

	function setHour(key: 'nightStartHour' | 'nightEndHour', hour: number) {
		store.baby[key] = hour;
		store.saveProfile();
	}

	// Night hours as the baby actually sleeps, offered in the sheet; never applied by itself.
	const proposal = $derived(sheet === 'hours' ? proposeNightHours(store.live, clock.now) : null);
	const proposalDiffers = $derived(
		!!proposal && (proposal.nightStartHour !== nightStart || proposal.nightEndHour !== nightEnd)
	);
	function useProposal() {
		if (!proposal) return;
		Object.assign(store.baby, proposal);
		store.saveProfile();
	}

	// What the numbers do, in two everyday cases.
	const clockAfter = (h: number, min: number) => {
		const at = (h * 60 + min) % 1440;
		return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
	};
	const dayFeed = $derived((nightEnd + Math.max(1, Math.round(dayLen / 2))) % 24);
	const nightFeed = $derived((nightStart + 3) % 24);
</script>

{#snippet knob(checked: boolean, dim = false)}
	<span
		class={[
			'relative h-8 w-14 shrink-0 rounded-full transition-colors',
			checked ? 'bg-ink' : 'bg-line',
			dim && 'opacity-40'
		]}
	>
		<span
			class={[
				'absolute top-1 left-1 size-6 rounded-full bg-card shadow-card transition-transform',
				checked && 'translate-x-6'
			]}
		></span>
	</span>
{/snippet}

{#snippet pencil()}
	<span class="-my-1 -mr-1 grid size-7 place-items-center rounded-full bg-card/70 text-ink">
		<Pencil size={13} />
	</span>
{/snippet}

<h2 class="mb-2 px-2 text-sm font-medium text-muted">{t.feedSettings.limit.title}</h2>
<div class="overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
	<button
		class="flex min-h-14 w-full items-center justify-between gap-3 border-b border-line px-3 py-2 text-left active:bg-card-2"
		role="switch"
		aria-checked={on}
		aria-disabled={required}
		onclick={toggle}
	>
		<span class="min-w-0">
			{t.feedSettings.limit.toggle}
			<span class="block text-xs text-muted">
				{required
					? t.feedSettings.limit.hintRequired
					: on
						? t.feedSettings.limit.hintOn
						: t.feedSettings.limit.hintOff}
			</span>
		</span>
		{@render knob(on, required)}
	</button>
	<div class="p-2 pt-3">
		<div class={['flex gap-1.5', !on && 'opacity-40']}>
			<button
				class="min-w-[112px] rounded-l-[22px] rounded-r-lg border border-transparent bg-accent/35 p-3 text-left active:scale-[0.98]"
				style:flex-grow={dayLen}
				style:flex-basis="0"
				disabled={!on}
				onclick={() => (sheet = 'day')}
			>
				<span class="flex items-center gap-1.5 text-sm">
					<Sun size={17} /> <span class="flex-1">{t.feedSettings.limit.day}</span>
					{#if on}{@render pencil()}{/if}
				</span>
				<b class="tnum mt-2 block text-[28px] leading-none font-semibold"
					>{on ? hm(capped(day)) : '–'}{#if on}<span class="text-base font-medium"> h</span>{/if}</b
				>
				<span class="mt-1.5 block text-xs text-muted">
					{#if !on}
						{t.feedSettings.limit.off}
					{:else if required && day > 180}
						{t.feedSettings.limit.notYet(hm(day))}
					{:else if day <= recommended}
						{t.feedSettings.limit.withinRange}
					{:else}
						{t.feedSettings.limit.aboveRecommended(hm(recommended))}
					{/if}
				</span>
			</button>
			<button
				class={[
					'min-w-[112px] rounded-l-lg rounded-r-[22px] p-3 text-left active:scale-[0.98]',
					// Without its own number the night tile is only an echo of the day.
					night === 'same'
						? 'border border-dashed border-[var(--c-night)]/60 text-muted'
						: 'border border-transparent bg-[var(--c-night)]/22'
				]}
				style:flex-grow={24 - dayLen}
				style:flex-basis="0"
				disabled={!on}
				onclick={() => {
					if (night === 'same') toggleNight();
					sheet = 'night';
				}}
			>
				<span class="flex items-center gap-1.5 text-sm">
					<Moon size={17} /> <span class="flex-1">{t.feedSettings.limit.night}</span>
					{#if on && night !== 'same'}{@render pencil()}{/if}
				</span>
				{#if !on}
					<b class="mt-2 block text-[28px] leading-none font-semibold">–</b>
				{:else if nightValue === 'none'}
					<b class="mt-2 block text-[19px] leading-7 font-semibold">{t.feedSettings.limit.noWake}</b
					>
				{:else}
					<b class="tnum mt-2 block text-[28px] leading-none font-semibold"
						>{hm(capped(nightValue))}<span class="text-base font-medium"> h</span></b
					>
				{/if}
				<span class="mt-1.5 block text-xs text-muted">
					{#if !on}
						{t.feedSettings.limit.off}
					{:else if night === 'same'}
						{t.feedSettings.limit.sameAsDay}
					{:else if night === 'none'}
						{t.feedSettings.limit.noLimit}
					{:else if required && night > 180}
						{t.feedSettings.limit.notYet(hm(night))}
					{:else}
						{t.feedSettings.limit.own}
					{/if}
				</span>
			</button>
		</div>
		<!-- the seams of the day, under the tiles -->
		<button
			class="tnum relative mt-1.5 block h-8 w-full text-xs text-muted after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']"
			onclick={() => (sheet = 'hours')}
			aria-label={t.feedSettings.limit.editNight}
		>
			<span class="absolute top-1.5 left-1">{hh(nightEnd)}</span>
			<span
				class="absolute top-0 flex h-7 -translate-x-1/2 items-center gap-1 rounded-full bg-card-2 px-2.5 font-medium text-ink"
				style:left="clamp(118px, {(dayLen / 24) * 100}%, calc(100% - 118px))"
			>
				<Moon size={12} />
				{hh(nightStart)}
			</span>
			<span class="absolute top-1.5 right-1">{hh(nightEnd)}</span>
		</button>
	</div>
	{#if on}
		<button
			class="flex min-h-14 w-full items-center justify-between gap-3 border-t border-line px-3 py-2 text-left active:bg-card-2"
			role="switch"
			aria-checked={night !== 'same'}
			onclick={toggleNight}
		>
			<span class="min-w-0">
				{t.feedSettings.limit.nightDiffers}
				<span class="block text-xs text-muted">
					{night === 'same'
						? t.feedSettings.limit.nightSame(hm(capped(day)))
						: t.feedSettings.limit.nightOwn}
				</span>
			</span>
			{@render knob(night !== 'same')}
		</button>
	{/if}
	<button
		class="flex min-h-14 w-full items-center justify-between gap-3 border-t border-line px-3 py-2 text-left active:bg-card-2"
		onclick={() => (sheet = 'hours')}
	>
		<span class="min-w-0">
			{t.feedSettings.limit.babyNight}
			<span class="block text-xs text-muted">{t.feedSettings.limit.babyNightHint}</span>
		</span>
		<span class="flex shrink-0 items-center gap-1">
			<b class="tnum font-semibold">{hh(nightStart)} – {hh(nightEnd)}</b>
			<ChevronRight size={16} class="text-muted" />
		</span>
	</button>
</div>

{#if on}
	<div class="mt-3 space-y-1.5 rounded-[22px] bg-card-2 p-3 text-sm">
		<div class="text-xs text-muted">{t.feedSettings.limit.meaning}</div>
		<p class="flex items-center gap-2">
			<Sun size={16} class="shrink-0" />
			{t.feedSettings.limit.dayExample(hh(dayFeed), clockAfter(dayFeed, capped(day)))}
		</p>
		<p class="flex items-center gap-2">
			<Moon size={16} class="shrink-0" />
			{#if nightValue === 'none'}
				{t.feedSettings.limit.nightNoWake}
			{:else}
				{t.feedSettings.limit.nightExample(
					hh(nightFeed),
					clockAfter(nightFeed, capped(nightValue))
				)}
			{/if}
		</p>
	</div>
{:else}
	<p class="mt-3 rounded-[22px] bg-card-2 p-3 text-sm text-muted">
		{t.feedSettings.limit.offNote}
	</p>
{/if}
<p class="mt-2 px-3 text-xs text-muted">
	{t.feedSettings.limit.footer}
</p>
<BottomSheet
	open={sheet !== null}
	title={sheet ? titles[sheet] : ''}
	onclose={() => (sheet = null)}
>
	{#if sheet === 'day' || sheet === 'night'}
		{@const isNight = sheet === 'night'}
		<div class="space-y-3 pb-2">
			{#if isNight}
				<button
					class={[
						'h-12 w-full rounded-2xl text-[15px] font-medium',
						night === 'none' ? 'bg-ink text-bg' : 'bg-card shadow-card',
						required && 'opacity-40'
					]}
					disabled={required}
					onclick={() => setNight('none')}>{t.feedSettings.limit.noLimitNoWake}</button
				>
			{:else}
				<p class="px-1 text-sm">
					{t.feedSettings.limit.recommendedNow}
					<b class="tnum">{t.feedSettings.limit.atMost(hm(recommended))}</b>
				</p>
			{/if}
			<div class="grid grid-cols-5 gap-1.5">
				{#each gapChips as min (min)}
					{@const blocked = isNight ? required && min > 180 : firstStage && min > recommended}
					<button
						class={[
							'tnum h-12 rounded-2xl text-[15px] font-medium',
							(isNight ? night : day) === min ? 'bg-ink text-bg' : 'bg-card shadow-card',
							blocked && 'opacity-40'
						]}
						disabled={blocked}
						onclick={() => (isNight ? setNight(min) : setDay(min))}>{hm(min)}</button
					>
				{/each}
			</div>
			<p class="px-1 text-xs leading-snug text-muted">
				{#if isNight}
					{t.feedSettings.limit.nightNote(`${hh(nightStart)} – ${hh(nightEnd)}`)}
					{required ? t.feedSettings.limit.nightRequired : t.feedSettings.limit.nightLonger}
				{:else if firstStage}
					{t.feedSettings.limit.firstStage}
				{:else}
					{t.feedSettings.limit.later}
				{/if}
			</p>
		</div>
	{:else if sheet === 'hours'}
		<div class="space-y-4 pb-2">
			{#if proposal && proposalDiffers}
				{@const said = t.feedSettings.limit.proposal(
					`${hh(proposal.nightStartHour)} – ${hh(proposal.nightEndHour)}`
				)}
				<div class="flex items-center gap-3 rounded-[22px] bg-accent/30 p-3">
					<p class="min-w-0 flex-1 text-sm leading-snug">
						{said.before}<b class="tnum">{said.bold}</b>{said.after}
					</p>
					<button
						class="h-11 shrink-0 rounded-full bg-ink px-4 text-sm font-medium text-bg"
						onclick={useProposal}>{t.feedSettings.limit.useProposal}</button
					>
				</div>
			{/if}
			{#each [{ key: 'nightStartHour', label: t.feedSettings.limit.nightFrom, hours: [17, 18, 19, 20, 21, 22, 23] }, { key: 'nightEndHour', label: t.feedSettings.limit.nightTo, hours: [4, 5, 6, 7, 8, 9, 10] }] as const as g (g.key)}
				<div>
					<div class="mb-2 px-1 text-sm text-muted">{g.label}</div>
					<div class="grid grid-cols-7 gap-1">
						{#each g.hours as hour (hour)}
							<button
								class={[
									'tnum h-12 rounded-2xl text-[15px] font-medium',
									store.baby[g.key] === hour ? 'bg-ink text-bg' : 'bg-card shadow-card'
								]}
								onclick={() => setHour(g.key, hour)}>{hour}</button
							>
						{/each}
					</div>
				</div>
			{/each}
			<p class="px-1 text-xs leading-snug text-muted">
				{t.feedSettings.limit.hoursNote}
			</p>
		</div>
	{/if}
</BottomSheet>
