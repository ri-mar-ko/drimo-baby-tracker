<script lang="ts">
	// First run after sign-in: join via an invite link, or set up the baby.
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ChevronRight } from '@lucide/svelte';
	import { ageDays, isoDate } from '#lib/format.ts';
	import { dateFormatter, t } from '#lib/i18n.ts';
	import { session } from '#lib/session.svelte.ts';
	import {
		DEFAULT_TYPES,
		ROLE_LABEL,
		type BabyProfile,
		type FeedLimit,
		type FeedingType,
		type Role,
		type Sex
	} from '#lib/types.ts';

	const wid = $derived(page.url.searchParams.get('w'));
	const code = $derived(page.url.searchParams.get('c'));
	// The role the invite was made for; the rules check it against the invite.
	const role = $derived.by<Role>(() => {
		const r = page.url.searchParams.get('r');
		return r === 'carer' || r === 'viewer' ? r : 'parent';
	});

	// Setup in two short steps: who the baby is, then feeding. Only the name is required.
	let step = $state<1 | 2>(1);
	let name = $state('');
	let birthDate = $state(isoDate(Date.now()));
	let sex = $state<Sex | undefined>();
	let weightDraft = $state('');
	let feedingType = $state<FeedingType>('breast');
	let maxFeedGapMin = $state(150);
	/** Asked only for a baby 2 weeks or older; younger ones confirm it on Home. */
	let regained = $state<boolean | undefined>();
	let busy = $state(false);
	/** Said here instead of a spinner that waits for the signal. */
	let offlineNote = $state<string | null>(null);
	const offline = () => typeof navigator !== 'undefined' && !navigator.onLine;
	const birthWeightG = $derived(Number(weightDraft.replace(/\D/g, '')) || undefined);
	const weightOk = $derived(
		!weightDraft.trim() || (!!birthWeightG && birthWeightG >= 500 && birthWeightG <= 8000)
	);
	const age = $derived(birthDate ? ageDays(birthDate, Date.now()) : 0);
	// A family that starts with an older baby: past 6 weeks the feed limit is a
	// choice, so it is asked here with the age's usual answer preselected; past
	// 3 months the birth-weight question is long settled.
	let limitPick = $state<FeedLimit | undefined>();
	const limit = $derived<FeedLimit>(limitPick ?? (age >= 184 ? 'off' : age >= 42 ? 'day' : 'all'));
	const limits: { value: FeedLimit; label: string }[] = [
		{ value: 'all', label: t.onboarding.feeding.limitAll },
		{ value: 'day', label: t.onboarding.feeding.limitDay },
		{ value: 'off', label: t.onboarding.feeding.limitOff }
	];

	const signedIn = $derived(t.onboarding.signedInAs(session.user?.email ?? ''));

	const canNext = $derived(!!name.trim() && !!birthDate && weightOk);
	const dmy = dateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric' });
	const born = $derived.by(() => {
		if (!birthDate) return t.onboarding.baby.pickDate;
		const [y, m, d] = birthDate.split('-').map(Number);
		return dmy.format(new Date(y, m - 1, d));
	});

	const sexes = [
		{ value: 'm', label: t.onboarding.baby.boy },
		{ value: 'f', label: t.onboarding.baby.girl }
	] as const;
	const feedings: { value: FeedingType; label: string }[] = [
		{ value: 'breast', label: t.onboarding.feeding.breast },
		{ value: 'formula', label: t.onboarding.feeding.formula },
		{ value: 'mixed', label: t.onboarding.feeding.mixed }
	];
	const gaps = $derived(age >= 42 ? [150, 180, 240] : [120, 150, 180]);
	const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

	async function create() {
		offlineNote = offline() ? t.onboarding.feeding.offline : null;
		if (offlineNote) return;
		busy = true;
		const baby: BabyProfile = {
			name: name.trim(),
			birthDate,
			// Unset ones stay out of the doc (ignoreUndefinedProperties).
			sex,
			birthWeightG: weightOk ? birthWeightG : undefined,
			feedingType,
			// The stage notice on Home sets it once a weighing reaches the birth weight.
			weightRegained: age >= 91 || (age >= 14 && regained === true),
			maxFeedGapMin,
			...(age >= 42 ? { feedLimit: limit } : {}),
			// Solids are usually under way by 6 months.
			enabledTypes: age >= 184 ? [...DEFAULT_TYPES, 'meal'] : [...DEFAULT_TYPES],
			nightStartHour: 21,
			nightEndHour: 7
		};
		await session.createWorkspace(baby);
		busy = false;
	}

	async function join() {
		if (!wid || !code) return;
		offlineNote = offline() ? t.onboarding.invite.offline : null;
		if (offlineNote) return;
		busy = true;
		await session.join(wid, code, role);
		busy = false;
		if (session.status === 'ready') goto(resolve('/'));
	}
</script>

<div class="pt-8">
	<div
		class="flex items-center justify-between gap-3 rounded-full bg-card py-1.5 pr-1.5 pl-4 shadow-card"
	>
		<span class="min-w-0 truncate text-sm">
			{signedIn.before}<b>{signedIn.bold}</b>{signedIn.after}
		</span>
		<button
			class="shrink-0 rounded-full bg-card-2 px-3 py-1.5 text-sm font-medium"
			onclick={() => session.signOut()}
		>
			{t.onboarding.changeAccount}
		</button>
	</div>
	<p class="mt-4 text-sm text-muted">{t.onboarding.hello(session.me?.name ?? '')}</p>

	{#if wid && code}
		<h1 class="mt-1 text-[34px] leading-tight font-semibold tracking-tight">
			{t.onboarding.invite.title}
		</h1>
		<p class="mt-3 text-[17px] text-muted">
			{t.onboarding.invite.lead}
		</p>
		<p class="mt-2 text-[15px]">
			{t.onboarding.invite.yourRole} <b>{ROLE_LABEL[role]}</b>
			<span class="text-muted"> · {t.onboarding.invite.roleNote[role]}</span>
		</p>
		{#if offlineNote ?? session.error}
			<p class="mt-4 rounded-2xl bg-feed-soft p-3 text-sm">{offlineNote ?? session.error}</p>
		{/if}
		<button class="btn-primary mt-8 h-16 text-lg" disabled={busy} onclick={join}>
			{busy ? t.onboarding.invite.joining : t.onboarding.invite.join}
		</button>
		<a class="btn-ghost mx-auto mt-2" href={resolve('/')}>{t.onboarding.invite.createInstead}</a>
	{:else if step === 1 && session.loadFailed}
		<!-- not known whether this account already has a family: no "create" until it is -->
		<h1 class="mt-1 text-[34px] leading-tight font-semibold tracking-tight">
			{t.onboarding.loadFailed.title}
		</h1>
		<p class="mt-4 rounded-2xl bg-feed-soft p-3 text-sm">{session.error}</p>
		<p class="mt-3 text-[15px] text-muted">
			{t.onboarding.loadFailed.note}
		</p>
		<button
			class="btn-primary mt-8 h-16 text-lg"
			disabled={busy}
			onclick={async () => {
				busy = true;
				await session.retry();
				busy = false;
			}}
		>
			{busy ? t.onboarding.loadFailed.loading : t.onboarding.loadFailed.retry}
		</button>
	{:else if session.started}
		<!-- one family per copy: nothing to set up, the way in is an invitation -->
		<h1 class="mt-1 text-[34px] leading-tight font-semibold tracking-tight">
			{t.onboarding.started.title}
		</h1>
		<p class="mt-3 text-[17px] text-muted">{t.onboarding.started.text}</p>
	{:else if step === 1}
		<div class="mt-1 flex items-baseline justify-between gap-3">
			<h1 class="text-[34px] leading-tight font-semibold tracking-tight">
				{t.onboarding.baby.title}
			</h1>
			<span class="tnum shrink-0 text-sm text-muted">1 / 2</span>
		</div>
		{#if session.error}
			<!-- why this account is here: removed from a family, or not allowed -->
			<p class="mt-4 rounded-2xl bg-feed-soft p-3 text-sm">{session.error}</p>
		{/if}
		<p class="mt-3 text-[15px] text-muted">
			{t.onboarding.baby.inviteHint}
		</p>

		<div class="mt-6 rounded-[28px] bg-card p-2 shadow-card">
			<label class="flex h-14 items-center justify-between gap-3 border-b border-line px-3">
				<span class="shrink-0">{t.onboarding.baby.name}</span>
				<input
					class="min-w-0 flex-1 bg-transparent text-right font-semibold outline-none placeholder:font-normal placeholder:text-muted/70"
					placeholder={t.onboarding.baby.namePlaceholder}
					enterkeyhint="next"
					bind:value={name}
					{@attach (el) => el.focus()}
				/>
			</label>
			<!-- the row is the native calendar, as in the profile: tap anywhere on it -->
			<label
				class="relative flex h-14 items-center justify-between gap-3 border-b border-line px-3 active:bg-card-2"
			>
				<span>{t.onboarding.baby.birthDate}</span>
				<span class="flex items-center gap-1">
					<b class="tnum font-semibold">{born}</b>
					<ChevronRight size={16} class="text-muted" />
				</span>
				<input
					type="date"
					class="absolute inset-0 opacity-0"
					max={isoDate(Date.now())}
					bind:value={birthDate}
					aria-label={t.onboarding.baby.birthDate}
				/>
			</label>
			<div
				class="flex h-14 items-center justify-between gap-3 border-b border-line px-3"
				role="group"
				aria-label={t.onboarding.baby.sex}
			>
				<span>{t.onboarding.baby.sex}</span>
				<span class="flex gap-1.5">
					{#each sexes as s (s.value)}
						<button
							class={[
								'h-10 rounded-full px-4 text-[15px] font-medium',
								sex === s.value ? 'bg-ink text-bg' : 'bg-card-2'
							]}
							aria-pressed={sex === s.value}
							onclick={() => (sex = sex === s.value ? undefined : s.value)}>{s.label}</button
						>
					{/each}
				</span>
			</div>
			<label class="flex min-h-14 items-center justify-between gap-3 px-3 py-2">
				<span>
					{t.onboarding.baby.birthWeight}
					<span class="block text-xs text-muted">
						{weightOk ? t.onboarding.baby.optional : t.onboarding.baby.weightHint}
					</span>
				</span>
				<span class="flex items-baseline gap-1">
					<!-- text with the number keyboard: no stepper arrows on the field -->
					<input
						class="tnum w-20 bg-transparent text-right font-semibold outline-none placeholder:font-normal placeholder:text-muted/70"
						inputmode="numeric"
						pattern="[0-9]*"
						placeholder="3450"
						bind:value={weightDraft}
					/>
					<span class="text-muted">g</span>
				</span>
			</label>
		</div>

		<button class="btn-primary mt-6 h-16 text-lg" disabled={!canNext} onclick={() => (step = 2)}>
			{t.onboarding.baby.next}
		</button>
	{:else}
		<div class="mt-1 flex items-baseline justify-between gap-3">
			<h1 class="text-[34px] leading-tight font-semibold tracking-tight">
				{t.onboarding.feeding.title}
			</h1>
			<span class="tnum shrink-0 text-sm text-muted">2 / 2</span>
		</div>

		<div class="mt-6 grid grid-cols-3 gap-2">
			{#each feedings as f (f.value)}
				<button
					class={[
						'h-14 rounded-2xl px-1 text-[15px] leading-tight font-medium',
						feedingType === f.value ? 'bg-ink text-bg' : 'bg-card shadow-card'
					]}
					aria-pressed={feedingType === f.value}
					onclick={() => (feedingType = f.value)}>{f.label}</button
				>
			{/each}
		</div>

		{#if age >= 42}
			<h2 class="mt-6 px-1 text-[17px] font-semibold">{t.onboarding.feeding.limitTitle}</h2>
			<div class="mt-2 grid grid-cols-3 gap-2">
				{#each limits as l (l.value)}
					<button
						class={[
							'h-14 rounded-2xl px-1 text-[15px] leading-tight font-medium',
							limit === l.value ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						aria-pressed={limit === l.value}
						onclick={() => (limitPick = l.value)}>{l.label}</button
					>
				{/each}
			</div>
			<p class="mt-2 px-1 text-xs leading-snug text-muted">
				{t.onboarding.feeding.limitNote}
			</p>
		{/if}

		<div class={[limit === 'off' && age >= 42 && 'hidden']}>
			<h2 class="mt-6 px-1 text-[17px] font-semibold">{t.onboarding.feeding.gapTitle}</h2>
			<div class="mt-2 grid grid-cols-3 gap-2">
				{#each gaps as min (min)}
					<button
						class={[
							'tnum h-14 rounded-2xl text-[17px] font-semibold',
							maxFeedGapMin === min ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						aria-pressed={maxFeedGapMin === min}
						onclick={() => (maxFeedGapMin = min)}>{hm(min)} h</button
					>
				{/each}
			</div>
			<p class="mt-2 px-1 text-xs leading-snug text-muted">
				{t.onboarding.feeding.gapNote}
			</p>
		</div>

		{#if age >= 14 && age < 91}
			<h2 class="mt-6 px-1 text-[17px] font-semibold">
				{t.onboarding.feeding.regainedTitle(name.trim())}
			</h2>
			<div class="mt-2 grid grid-cols-2 gap-2">
				{#each [true, false] as v (v)}
					<button
						class={[
							'h-14 rounded-2xl text-[15px] font-medium',
							regained === v ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						aria-pressed={regained === v}
						onclick={() => (regained = v)}
						>{v ? t.onboarding.feeding.yes : t.onboarding.feeding.notYet}</button
					>
				{/each}
			</div>
			<p class="mt-2 px-1 text-xs leading-snug text-muted">
				{t.onboarding.feeding.regainedNote}
			</p>
		{/if}

		{#if offlineNote ?? session.error}
			<p class="mt-4 rounded-2xl bg-feed-soft p-3 text-sm">{offlineNote ?? session.error}</p>
		{/if}
		<button class="btn-primary mt-6 h-16 text-lg" disabled={busy} onclick={create}>
			{busy ? t.onboarding.feeding.creating : t.onboarding.feeding.start}
		</button>
		<button class="btn-ghost mx-auto mt-2" disabled={busy} onclick={() => (step = 1)}
			>{t.onboarding.feeding.back}</button
		>
	{/if}

	<button class="btn-ghost mx-auto mt-4" onclick={() => session.signOut()}
		>{t.settings.signOut}</button
	>
</div>
