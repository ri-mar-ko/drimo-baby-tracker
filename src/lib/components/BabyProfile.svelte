<script lang="ts">
	// Baby profile: who the baby is, how it's fed and what the current stage means.
	// Every value is a row: a tap edits it in a sheet. The feed limit and the
	// night hours are on Feeding and waking (FeedWakeSettings).
	import { dateFormatter, numberFormatter, t } from '#lib/i18n.ts';
	import { ChevronRight } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { ageDays, isoDate } from '#lib/format.ts';
	import { stageIndex, stageLines, stages } from '#lib/guidance/stages.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { FeedingType } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import AvatarSheet from './AvatarSheet.svelte';
	import BabyAvatar from './BabyAvatar.svelte';
	import StageLineIcon from './StageLineIcon.svelte';
	import StagePlan from './StagePlan.svelte';
	import BottomSheet from './ui/BottomSheet.svelte';
	import SettingRow from './ui/SettingRow.svelte';

	type Sheet = 'name' | 'sex' | 'feeding' | 'birthWeight';
	let sheet = $state<Sheet | null>(null);
	let draft = $state('');
	let planOpen = $state(false);
	let photoOpen = $state(false);

	const grams = numberFormatter();
	const titles: Record<Sheet, string> = {
		name: t.babyProfile.name,
		sex: t.babyProfile.sex,
		feeding: t.babyProfile.feeding,
		birthWeight: t.babyProfile.birthWeight
	};
	const dmy = dateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric' });

	const age = $derived(ageDays(store.baby.birthDate, clock.now));
	const stage = $derived(stageIndex({ ageDays: age, ...store.limit }));
	const firstStage = $derived(stage === 0);
	const lastG = $derived(store.lastWeight?.data.weightG);
	const birthG = $derived(store.baby.birthWeightG);
	const born = $derived.by(() => {
		const [y, m, d] = store.baby.birthDate.split('-').map(Number);
		return dmy.format(new Date(y, m - 1, d));
	});
	const weightNote = $derived.by(() => {
		if (!lastG) return t.babyProfile.weight.none;
		if (!birthG) return t.babyProfile.weight.noBirthWeight;
		return lastG >= birthG
			? t.babyProfile.weight.above(grams.format(lastG - birthG))
			: t.babyProfile.weight.below(grams.format(birthG - lastG));
	});

	function edit(what: Sheet) {
		sheet = what;
		draft = what === 'name' ? store.baby.name : String(store.baby.birthWeightG ?? '');
	}

	// As in onboarding: grams as digits; an empty field clears a wrong birth weight.
	const draftG = $derived(Number(draft.replace(/\D/g, '')) || undefined);
	const draftOk = $derived(
		sheet === 'name'
			? !!draft.trim()
			: !draft.trim() || (!!draftG && draftG >= 500 && draftG <= 8000)
	);

	function saveDraft() {
		if (!draftOk) return;
		if (sheet === 'name') store.baby.name = draft.trim();
		else if (draftG) store.baby.birthWeightG = draftG;
		else delete store.baby.birthWeightG;
		store.saveProfile();
		sheet = null;
	}

	// A birth date in the future or a cleared field would break the age everywhere:
	// the row keeps the saved date.
	function setBirthDate(e: Event & { currentTarget: HTMLInputElement }) {
		const value = e.currentTarget.value;
		if (!value || value > isoDate(Date.now())) {
			e.currentTarget.value = store.baby.birthDate;
			if (value) store.showToast(t.babyProfile.futureBirthDate);
			return;
		}
		store.baby.birthDate = value;
		store.saveProfile();
	}

	const sexes = [
		{ value: 'm', label: t.babyProfile.sexes.m },
		{ value: 'f', label: t.babyProfile.sexes.f }
	] as const;
	const sexLabel = $derived(sexes.find((s) => s.value === store.baby.sex)?.label);

	function setSex(value: 'm' | 'f') {
		store.baby.sex = value;
		store.saveProfile();
		sheet = null;
	}

	const feedings: { value: FeedingType; label: string }[] = [
		{ value: 'breast', label: t.babyProfile.feedings.breast },
		{ value: 'formula', label: t.babyProfile.feedings.formula },
		{ value: 'mixed', label: t.babyProfile.feedings.mixed }
	];
	const feedingLabel = $derived(feedings.find((f) => f.value === store.baby.feedingType)?.label);

	function setFeeding(value: FeedingType) {
		store.baby.feedingType = value;
		store.saveProfile();
		sheet = null;
	}
</script>

<div class="overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
	<SettingRow
		label={t.babyProfile.photo}
		value={store.baby.avatar ? t.babyProfile.change : t.babyProfile.add}
		onclick={() => (photoOpen = true)}
	>
		{#snippet preview()}
			<BabyAvatar name={store.baby.name} size={36} src={store.baby.avatar} />
		{/snippet}
	</SettingRow>
	<SettingRow label={t.babyProfile.name} value={store.baby.name} onclick={() => edit('name')} />
	<!-- the row is the native calendar: tap anywhere on it -->
	<label
		class="relative flex min-h-14 items-center justify-between gap-3 border-b border-line px-3 py-2 active:bg-card-2"
	>
		<span>{t.babyProfile.birthDate}</span>
		<span class="flex items-center gap-1">
			<b class="tnum font-semibold">{born}</b>
			<ChevronRight size={16} class="text-muted" />
		</span>
		<input
			type="date"
			class="absolute inset-0 opacity-0"
			max={isoDate(clock.now)}
			required
			value={store.baby.birthDate}
			onchange={setBirthDate}
			aria-label={t.babyProfile.birthDate}
		/>
	</label>
	<SettingRow
		label={t.babyProfile.sex}
		value={sexLabel ?? t.babyProfile.set}
		hint={sexLabel ? undefined : t.babyProfile.sexHint}
		onclick={() => (sheet = 'sex')}
	/>
	<SettingRow
		label={t.babyProfile.feeding}
		value={feedingLabel ?? t.babyProfile.set}
		onclick={() => (sheet = 'feeding')}
	/>
	<SettingRow
		label={t.babyProfile.birthWeight}
		value={birthG ? `${grams.format(birthG)} g` : t.babyProfile.set}
		onclick={() => edit('birthWeight')}
	/>
	<SettingRow
		label={t.babyProfile.lastWeight}
		value={lastG ? `${grams.format(lastG)} g` : t.babyProfile.add}
		hint={weightNote}
		last
		onclick={() => ui.open('growth')}
	/>
</div>

<div class="mt-3 rounded-[28px] bg-card p-4 shadow-card">
	<div class="text-[13px] text-muted">{t.babyProfile.stage.title}</div>
	<div class="mt-1 text-[17px] font-semibold">
		{t.babyProfile.stage.ofAll(stage + 1, stages.length, stages[stage].name)}
	</div>
	{#each stageLines(stage, store.baby.sex, store.baby.feedingType).slice(0, firstStage ? 3 : 2) as line (line.text)}
		<p class="mt-1.5 text-sm leading-snug"><StageLineIcon topic={line.topic} />{line.text}</p>
	{/each}
	<button
		class="mt-3 -mb-1 flex h-12 w-full items-center justify-between border-t border-line pt-1 font-medium"
		onclick={() => (planOpen = true)}
	>
		{t.babyProfile.stage.fullPlan}
		<ChevronRight size={16} class="text-muted" />
	</button>
</div>

<BottomSheet
	open={sheet !== null}
	title={sheet ? titles[sheet] : ''}
	onclose={() => (sheet = null)}
>
	{#if sheet === 'name' || sheet === 'birthWeight'}
		<div class="space-y-4">
			<div class="rounded-3xl bg-card p-5 text-center shadow-card">
				{#if sheet === 'name'}
					<input
						class="w-full bg-transparent text-center text-3xl font-semibold outline-none placeholder:font-normal placeholder:text-muted/70"
						placeholder={t.babyProfile.sheet.namePlaceholder}
						enterkeyhint="done"
						bind:value={draft}
						onkeydown={(e) => e.key === 'Enter' && saveDraft()}
						aria-label={t.babyProfile.name}
						{@attach (el) => el.focus()}
					/>
				{:else}
					<!-- text with the number keyboard: no stepper arrows on the field -->
					<input
						class="tnum w-32 bg-transparent text-right text-5xl font-semibold tracking-tight outline-none placeholder:text-muted/40"
						inputmode="numeric"
						pattern="[0-9]*"
						placeholder="3450"
						enterkeyhint="done"
						bind:value={draft}
						onkeydown={(e) => e.key === 'Enter' && saveDraft()}
						aria-label={t.babyProfile.sheet.birthWeightLabel}
						{@attach (el) => el.focus()}
					/>
					<span class="text-lg text-muted"> g</span>
				{/if}
			</div>
			<!-- an invalid value keeps the sheet open and says why, as onboarding does -->
			<p class={['-mt-1 px-1 text-xs leading-snug', draftOk ? 'text-muted' : 'text-feed']}>
				{#if sheet === 'name'}
					{draftOk ? t.babyProfile.sheet.nameNote : t.babyProfile.sheet.nameMissing}
				{:else if draft.trim()}
					{t.babyProfile.sheet.gramsExample}
				{:else if birthG}
					{t.babyProfile.sheet.emptyClears}
				{:else}
					{t.babyProfile.sheet.optional}
				{/if}
			</p>
			<button class="btn-primary" disabled={!draftOk} onclick={saveDraft}>{t.common.save}</button>
		</div>
	{:else if sheet === 'sex'}
		<div class="space-y-3 pb-2">
			<div class="grid grid-cols-2 gap-2">
				{#each sexes as s (s.value)}
					<button
						class={[
							'h-14 rounded-2xl text-[17px] font-medium',
							store.baby.sex === s.value ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						onclick={() => setSex(s.value)}>{s.label}</button
					>
				{/each}
			</div>
			<p class="px-1 text-xs leading-snug text-muted">
				{t.babyProfile.sheet.sexNote}
			</p>
		</div>
	{:else if sheet === 'feeding'}
		<div class="space-y-3 pb-2">
			<div class="grid grid-cols-3 gap-2">
				{#each feedings as f (f.value)}
					<button
						class={[
							'h-14 rounded-2xl px-1 text-[15px] leading-tight font-medium',
							store.baby.feedingType === f.value ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						onclick={() => setFeeding(f.value)}>{f.label}</button
					>
				{/each}
			</div>
			<p class="px-1 text-xs leading-snug text-muted">
				{t.babyProfile.sheet.feedingNote}
			</p>
		</div>
	{/if}
</BottomSheet>

<AvatarSheet open={photoOpen} onclose={() => (photoOpen = false)} />

<StagePlan
	open={planOpen}
	current={stage}
	waitingForWeight={age >= 14 && !store.baby.weightRegained}
	onclose={() => (planOpen = false)}
/>
