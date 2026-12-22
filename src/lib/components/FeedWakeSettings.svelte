<script lang="ts">
	// Feeding and waking: the limit tiles (FeedLimitCard), then the parents' own
	// wake times from about 4 months, and for a low birth weight the
	// pediatrician's release. Rows open a sheet; nothing changes by itself.
	import { clock } from '#lib/clock.svelte.ts';
	import { ageDays } from '#lib/format.ts';
	import { isLowBirthWeight } from '#lib/guidance/stages.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import FeedLimitCard from './FeedLimitCard.svelte';
	import BottomSheet from './ui/BottomSheet.svelte';
	import SettingRow from './ui/SettingRow.svelte';

	type Sheet = 'released' | 'napCap' | 'morning';
	let sheet = $state<Sheet | null>(null);

	const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')} h`;
	const titles: Record<Sheet, string> = {
		released: t.feedSettings.wake.lowBirthWeight,
		napCap: t.feedSettings.wake.napCap,
		morning: t.feedSettings.wake.morning
	};
	// Offered from about 4 months, when sleep splits into naps and a night.
	const CAPS_FROM_DAYS = 123;
	const capChips = [60, 90, 120, 150, 180];
	const morningChips = [330, 360, 390, 420, 450, 480, 510];
	const clockOf = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
	function setCap(key: 'napCapMin' | 'morningWakeMin', min: number | undefined) {
		if (min === undefined) delete store.baby[key];
		else store.baby[key] = min;
		store.saveProfile();
		sheet = null;
	}

	const age = $derived(ageDays(store.baby.birthDate, clock.now));
	const lowBirthWeight = $derived(isLowBirthWeight(store.baby.birthWeightG));
	function setReleased(v: boolean) {
		store.baby.wakingReleased = v;
		store.saveProfile();
		sheet = null;
	}
</script>

<FeedLimitCard />
{#if age >= CAPS_FROM_DAYS || store.baby.napCapMin || store.baby.morningWakeMin}
	<h2 class="mt-6 mb-2 px-1 text-[14px] font-semibold text-muted">{t.feedSettings.wake.title}</h2>
	<div class="overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
		<SettingRow
			label={t.feedSettings.wake.napCap}
			value={store.baby.napCapMin ? hm(store.baby.napCapMin) : t.feedSettings.wake.off}
			hint={t.feedSettings.wake.napCapHint}
			onclick={() => (sheet = 'napCap')}
		/>
		<SettingRow
			label={t.feedSettings.wake.morning}
			value={store.baby.morningWakeMin
				? clockOf(store.baby.morningWakeMin)
				: t.feedSettings.wake.off}
			hint={t.feedSettings.wake.morningHint}
			last
			onclick={() => (sheet = 'morning')}
		/>
	</div>
	<p class="mt-2 px-3 text-xs text-muted">
		{t.feedSettings.wake.note}
	</p>
{/if}
{#if lowBirthWeight}
	<div class="mt-3 overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
		<SettingRow
			label={t.feedSettings.wake.released}
			value={store.baby.wakingReleased ? t.feedSettings.wake.yes : t.feedSettings.wake.no}
			hint={t.feedSettings.wake.releasedHint}
			last
			onclick={() => (sheet = 'released')}
		/>
	</div>
	<p class="mt-2 px-3 text-xs text-muted">
		{t.feedSettings.wake.lowNote}
	</p>
{/if}

<BottomSheet
	open={sheet !== null}
	title={sheet ? titles[sheet] : ''}
	onclose={() => (sheet = null)}
>
	{#if sheet === 'released'}
		<div class="space-y-3 pb-2">
			<p class="px-1 text-sm leading-snug">
				{t.feedSettings.wake.releasedQuestion}
			</p>
			<div class="grid grid-cols-2 gap-2">
				{#each [{ v: false, label: t.feedSettings.wake.notYet }, { v: true, label: t.feedSettings.wake.yesReleased }] as o (o.label)}
					<button
						class={[
							'h-14 rounded-full text-[15px] font-semibold',
							!!store.baby.wakingReleased === o.v ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						onclick={() => setReleased(o.v)}>{o.label}</button
					>
				{/each}
			</div>
		</div>
	{:else if sheet === 'napCap' || sheet === 'morning'}
		{@const key = sheet === 'napCap' ? 'napCapMin' : 'morningWakeMin'}
		<div class="space-y-3 pb-2">
			<div class="grid grid-cols-4 gap-1.5">
				<button
					class={[
						'h-12 rounded-2xl text-[15px] font-medium',
						store.baby[key] === undefined ? 'bg-ink text-bg' : 'bg-card shadow-card'
					]}
					onclick={() => setCap(key, undefined)}>{t.feedSettings.wake.offShort}</button
				>
				{#each sheet === 'napCap' ? capChips : morningChips as min (min)}
					<button
						class={[
							'tnum h-12 rounded-2xl text-[15px] font-medium',
							store.baby[key] === min ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						onclick={() => setCap(key, min)}>{clockOf(min)}</button
					>
				{/each}
			</div>
			<p class="px-1 text-xs leading-snug text-muted">
				{sheet === 'napCap' ? t.feedSettings.wake.napCapNote : t.feedSettings.wake.morningNote}
			</p>
		</div>
	{/if}
</BottomSheet>
