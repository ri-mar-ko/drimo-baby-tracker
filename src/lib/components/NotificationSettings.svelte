<script lang="ts">
	// Push reminders, set per phone: each parent picks what they get and how early.
	import { BellRing } from '@lucide/svelte';
	import { t } from '#lib/i18n.ts';
	import { push } from '#lib/push.svelte.ts';
	import { store } from '#lib/store.svelte.ts';
	import Segmented from './ui/Segmented.svelte';

	const rows = [
		{ kind: 'wake', label: t.notifications.kinds.wake, hint: t.notifications.kinds.wakeHint },
		{ kind: 'feed', label: t.notifications.kinds.feed, hint: t.notifications.kinds.feedHint },
		{
			kind: 'soon',
			label: t.notifications.kinds.soon,
			hint: t.notifications.kinds.soonHint
		}
	] as const;
	const options = [
		{ value: 'off', label: t.notifications.off },
		...[0, 5, 10, 15, 30].map((m) => ({ value: String(m), label: String(m) }))
	];

	async function toggle(e: Event & { currentTarget: HTMLInputElement }) {
		const el = e.currentTarget;
		if (el.checked) await push.enable();
		else await push.disable();
		// Permission refused: untick again.
		el.checked = push.on;
	}
</script>

<div class="rounded-[28px] bg-card p-2 shadow-card">
	{#if store.mode !== 'cloud'}
		<p class="px-3 py-3 text-sm text-muted">{t.notifications.notInDemo}</p>
	{:else if !push.supported}
		<p class="px-3 py-3 text-sm text-muted">
			{t.notifications.unsupported}
		</p>
	{:else}
		<label class="flex min-h-14 items-center justify-between gap-3 px-3 py-2">
			<span>
				{t.notifications.thisPhone}
				<span class="block text-xs text-muted">{t.notifications.thisPhoneHint}</span>
			</span>
			<input
				type="checkbox"
				class="size-6 accent-[var(--ink)]"
				checked={push.on}
				disabled={push.busy}
				onchange={toggle}
			/>
		</label>
		{#if push.permission === 'denied'}
			<p class="px-3 pb-3 text-xs text-feed">
				{t.notifications.blocked}
			</p>
		{/if}
		{#if push.on}
			{#each rows as row (row.kind)}
				<div class="border-t border-line px-3 py-3">
					<div class="mb-2">
						{row.label} <span class="text-sm text-muted">· {t.notifications.minutesAhead}</span>
						<span class="block text-xs text-muted">{row.hint}</span>
					</div>
					<Segmented
						bind:value={
							() => String(push.leads[row.kind] ?? 'off'),
							(v) => push.setLead(row.kind, v === 'off' ? null : Number(v))
						}
						{options}
					/>
				</div>
			{/each}
			<label
				class="flex min-h-14 items-center justify-between gap-3 border-t border-line px-3 py-2"
			>
				<span>
					{t.notifications.timer}
					<span class="block text-xs text-muted">
						{t.notifications.timerHint}
					</span>
				</span>
				<input
					type="checkbox"
					class="size-6 accent-[var(--ink)]"
					checked={push.leads.timer !== null}
					onchange={(e) => push.setLead('timer', e.currentTarget.checked ? 0 : null)}
				/>
			</label>
			<label
				class="flex min-h-14 items-center justify-between gap-3 border-t border-line px-3 py-2"
			>
				<span>
					{t.notifications.daily}
					<span class="block text-xs text-muted">
						{t.notifications.dailyHint}
					</span>
				</span>
				<input
					type="checkbox"
					class="size-6 accent-[var(--ink)]"
					checked={push.leads.daily !== null}
					onchange={(e) => push.setLead('daily', e.currentTarget.checked ? 0 : null)}
				/>
			</label>
			<button
				class="flex h-14 w-full items-center gap-3 border-t border-line px-3 text-left font-medium"
				onclick={() => push.test()}
			>
				<BellRing size={20} />
				{t.notifications.test}
			</button>
		{/if}
	{/if}
</div>
{#if store.mode === 'cloud' && push.on}
	<p class="mt-2 px-2 text-xs text-muted">
		{t.notifications.footer}
	</p>
{/if}
