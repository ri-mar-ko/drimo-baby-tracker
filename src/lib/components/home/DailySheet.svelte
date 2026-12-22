<script lang="ts">
	// Daily: what the family gives every day. A tap ticks an item off for today
	// (an ordinary entry, with undo); below, the list is edited: a name, the
	// amount in the parents' own words and a reminder time, both optional. The
	// app gives no dose and no advice.
	import { Check, Plus, Trash2 } from '@lucide/svelte';
	import { VITAMIN_D, dailyEntry, type DailyRow } from '#lib/daily.ts';
	import { time } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import BottomSheet from '../ui/BottomSheet.svelte';

	let {
		open,
		rows,
		isToday,
		onclose
	}: { open: boolean; rows: DailyRow[]; isToday: boolean; onclose: () => void } = $props();

	let adding = $state(false);
	let name = $state('');
	let dose = $state('');
	let remind = $state<number | undefined>(undefined);
	const times = [7, 8, 9, 12, 18, 20].map((h) => h * 60);
	const clockOf = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

	function tick(r: DailyRow) {
		if (r.done) {
			// Ticked by mistake, or at another time: the entry opens for editing.
			onclose();
			return ui.open(r.done.type, r.done);
		}
		// Also on an earlier day being looked at: the toast names the day.
		store.add(dailyEntry(r, ui.newTime()));
	}

	function add() {
		const n = name.trim();
		if (!n) return;
		const id = crypto.randomUUID().slice(0, 8);
		const item = {
			id,
			name: n,
			...(dose.trim() ? { dose: dose.trim() } : {}),
			...(remind === undefined ? {} : { remindMin: remind })
		};
		store.baby.dailyItems = [...(store.baby.dailyItems ?? []), item];
		store.saveProfile();
		name = '';
		dose = '';
		remind = undefined;
		adding = false;
	}

	function remove(id: string) {
		store.baby.dailyItems = (store.baby.dailyItems ?? []).filter((x) => x.id !== id);
		store.saveProfile();
	}
</script>

<BottomSheet {open} title={t.widgets.titles.daily} {onclose}>
	<div class="space-y-3 pb-2">
		{#each rows as r (r.id)}
			<div class="flex items-center gap-2">
				<button
					class={[
						'flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-[22px] px-4 py-2 text-left',
						r.done ? 'bg-accent/30' : 'bg-card shadow-card active:scale-[0.98]'
					]}
					aria-pressed={!!r.done}
					onclick={() => tick(r)}
				>
					<span
						class={[
							'grid size-8 shrink-0 place-items-center rounded-full',
							r.done ? 'bg-ink text-bg' : 'border-2 border-line'
						]}
					>
						{#if r.done}<Check size={18} strokeWidth={2.6} />{/if}
					</span>
					<span class="min-w-0 flex-1">
						<span class="block truncate text-[17px] font-semibold"
							>{r.name}{#if r.dose}<span class="font-normal text-muted">&nbsp;· {r.dose}</span
								>{/if}</span
						>
						<span class="tnum block text-xs text-muted">
							{r.done
								? t.widgets.daily.givenAt(time(r.done.start))
								: !isToday
									? t.home.daily.pastDay
									: r.remindMin !== undefined
										? t.home.daily.reminderAt(clockOf(r.remindMin))
										: t.home.daily.tapToLog}
						</span>
					</span>
				</button>
				{#if r.id !== VITAMIN_D && store.canManage}
					<button
						class="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-card"
						aria-label={t.home.daily.remove(r.name)}
						onclick={() => remove(r.id)}
					>
						<Trash2 size={18} />
					</button>
				{/if}
			</div>
		{/each}

		{#if !store.canManage}
			<!-- the list is the parents' to change -->
		{:else if adding}
			<div class="space-y-3 rounded-[22px] bg-card p-4 shadow-card">
				<!-- svelte-ignore a11y_autofocus -->
				<input
					class="h-12 w-full border-b border-line bg-transparent text-lg font-semibold outline-none placeholder:font-normal placeholder:text-muted"
					placeholder={t.home.daily.namePlaceholder}
					autofocus
					bind:value={name}
				/>
				<input
					class="h-11 w-full border-b border-line bg-transparent text-base outline-none placeholder:text-muted"
					placeholder={t.home.daily.dosePlaceholder}
					maxlength="24"
					bind:value={dose}
				/>
				<div>
					<div class="mb-2 text-sm text-muted">{t.home.daily.reminder}</div>
					<div class="grid grid-cols-7 gap-1">
						<button
							class={[
								'h-11 rounded-2xl text-sm font-medium',
								remind === undefined ? 'bg-ink text-bg' : 'bg-card-2'
							]}
							onclick={() => (remind = undefined)}>{t.home.daily.noReminder}</button
						>
						{#each times as m (m)}
							<button
								class={[
									'tnum h-11 rounded-2xl text-sm font-medium',
									remind === m ? 'bg-ink text-bg' : 'bg-card-2'
								]}
								onclick={() => (remind = m)}>{clockOf(m)}</button
							>
						{/each}
					</div>
				</div>
				<button class="btn-primary h-12" disabled={!name.trim()} onclick={add}
					>{t.home.daily.add}</button
				>
			</div>
		{:else}
			<button
				class="flex h-12 w-full items-center justify-center gap-1.5 rounded-full text-[15px] font-medium text-muted"
				onclick={() => (adding = true)}
			>
				<Plus size={17} />{t.home.daily.addOwn}
			</button>
		{/if}
		<p class="px-1 text-xs leading-snug text-muted">
			{t.home.daily.note}
		</p>
	</div>
</BottomSheet>
