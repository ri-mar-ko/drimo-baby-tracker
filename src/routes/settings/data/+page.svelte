<script lang="ts">
	// Data and export: all entries as CSV, a backup file of everything and the
	// restore from one; in the demo, back to the sample data.
	import { Download, HardDriveDownload, HardDriveUpload, RotateCcw } from '@lucide/svelte';
	import {
		backupSpan,
		makeBackup,
		planRestore,
		readBackup,
		type Backup,
		type RestorePlan
	} from '#lib/backup.ts';
	import { download, eventsCsv } from '#lib/exportCsv.ts';
	import { isoDate } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { DEMO_KINDS } from '#lib/mock.ts';
	import { dmy } from '#lib/report.ts';
	import { store } from '#lib/store.svelte.ts';
	import { holdUpdates } from '#lib/update.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import BottomSheet from '#lib/components/ui/BottomSheet.svelte';
	import ParentsOnly from '../ParentsOnly.svelte';

	const b = t.settings.data.backup;

	function exportCsv() {
		// A removed member is no longer in the list: eventsCsv names them as such.
		const csv = eventsCsv(store.live.toReversed(), (id) => store.member(id)?.name ?? '');
		download(t.settings.data.csvFileName(store.baby.name), csv);
	}

	function saveBackup() {
		const now = Date.now();
		const backup = makeBackup($state.snapshot(store.events), store.baby, store.members, now);
		download(b.fileName(store.baby.name, isoDate(now)), JSON.stringify(backup), 'application/json');
	}

	// --- restore ----------------------------------------------------------------

	const offline = () => typeof navigator !== 'undefined' && !navigator.onLine;
	let picker = $state<HTMLInputElement>();
	let reading = $state(false);
	// The file as read, and what restoring it would do: shown before anything is written.
	let found = $state<{ backup: Backup; plan: RestorePlan; unreadable: number } | null>(null);
	let withProfile = $state(false);
	let progress = $state<number | null>(null);
	const span = $derived(found ? backupSpan(found.backup) : null);

	// Choosing a file sends the app to the background, which is when a new
	// version would otherwise take over and the choice would be lost.
	let letGo: (() => void) | null = null;
	function choose() {
		letGo?.();
		letGo = holdUpdates();
		picker?.click();
	}
	const chosen = () => {
		letGo?.();
		letGo = null;
	};
	$effect(() => chosen);

	async function picked() {
		const file = picker?.files?.[0];
		// The same file can be chosen again after a cancel.
		if (picker) picker.value = '';
		if (!file) return chosen();
		// In a family the entries are compared with the server's and written to it.
		if (store.mode === 'cloud' && offline()) {
			chosen();
			return store.showToast(b.offline);
		}
		reading = true;
		try {
			// No family's entries come near this size; a file that big is something else.
			const read = file.size > 50_000_000 ? null : readBackup(await file.text());
			if (!read?.ok) return store.showToast(read?.reason === 'newer' ? b.newer : b.notBackup);
			const current = await store.currentEvents();
			const plan = planRestore(read.backup, current, store.members, store.me, Date.now());
			// A family that is just starting takes the profile too; one with entries keeps its own.
			withProfile = !current.some((e) => !e.deleted);
			found = { backup: read.backup, plan, unreadable: read.unreadable };
		} catch (e) {
			console.error(e);
			store.showToast(b.readFailed);
		} finally {
			reading = false;
			chosen();
		}
	}

	async function restore() {
		if (!found) return;
		const { backup, plan } = found;
		if (store.mode === 'cloud' && offline()) return store.showToast(b.offline);
		progress = 0;
		try {
			await store.restore(
				plan.write,
				withProfile ? backup.baby : null,
				(done) => (progress = done)
			);
			store.showToast(plan.write.length > 0 ? b.done(plan.write.length) : b.profileDone);
			found = null;
		} catch (e) {
			console.error(e);
			store.showToast(b.failed);
		} finally {
			progress = null;
		}
	}

	// Replacing the sample data drops everything tried so far: asked first.
	let pending = $state<(typeof DEMO_KINDS)[number] | null>(null);
	function resetDemo() {
		if (!pending) return;
		store.resetDemo(pending.value);
		store.showToast(t.settings.data.replaced(pending.label));
		pending = null;
	}

	const row =
		'flex h-14 w-full items-center gap-3 border-b border-line px-3 text-left last:border-0';
</script>

<PageHeader title={t.settings.pages.data} />

{#if !store.canManage}
	<ParentsOnly />
{:else}
	<div class="rounded-[28px] bg-card p-2 shadow-card">
		<button class={row} onclick={exportCsv}>
			<Download size={20} />
			{t.settings.data.exportCsv}
		</button>
	</div>
	<p class="mt-2 px-3 text-xs text-muted">
		{t.settings.data.exportNote}
	</p>

	<div class="mt-6 rounded-[28px] bg-card p-2 shadow-card">
		<button class={row} onclick={saveBackup}>
			<HardDriveDownload size={20} />
			{b.save}
		</button>
		<button class={row} disabled={reading} onclick={choose}>
			<HardDriveUpload size={20} />
			{reading ? b.reading : b.restore}
		</button>
	</div>
	<input
		bind:this={picker}
		class="hidden"
		type="file"
		accept="application/json,.json"
		onchange={picked}
		oncancel={chosen}
	/>
	<p class="mt-2 px-3 text-xs text-muted">{b.note}</p>

	{#if store.mode === 'demo'}
		<h2 class="mt-6 mb-2 px-1 text-[14px] font-semibold text-muted">{t.settings.data.demoTitle}</h2>
		<div class="flex gap-2">
			{#each DEMO_KINDS as k (k.value)}
				<button
					class="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-card text-[14px] font-semibold shadow-card active:scale-95"
					onclick={() => (pending = k)}
				>
					<RotateCcw size={15} />{k.label}
				</button>
			{/each}
		</div>
		<p class="mt-2 px-3 text-xs text-muted">
			{t.settings.data.demoNote}
		</p>
	{/if}
{/if}

<BottomSheet
	open={found !== null}
	title={b.title}
	onclose={() => progress === null && (found = null)}
>
	{#if found}
		{@const { backup, plan, unreadable } = found}
		<div class="space-y-3 pb-2">
			<div class="space-y-1 px-1 text-[15px] leading-snug">
				<p class="font-semibold">
					{b.file(backup.baby.name, dmy(backup.exportedAt), backup.events.length)}
				</p>
				{#if span}<p class="text-muted">{b.span(dmy(span.from), dmy(span.to))}</p>{/if}
				{#if plan.write.length === 0}
					<p>{b.nothing}</p>
				{:else}
					{#if plan.added > 0}<p>{b.added(plan.added)}</p>{/if}
					{#if plan.broughtBack > 0}<p>{b.broughtBack(plan.broughtBack)}</p>{/if}
					{#if plan.kept > 0}<p>{b.kept(plan.kept)}</p>{/if}
				{/if}
				{#if unreadable > 0}<p class="text-muted">{b.unreadable(unreadable)}</p>{/if}
			</div>
			{#if plan.strangers.length > 0}
				<p class="rounded-2xl bg-feed-soft p-3 text-sm leading-snug">
					{b.strangers(plan.strangers)}
				</p>
			{/if}
			<button
				class="flex min-h-14 w-full items-center justify-between gap-3 rounded-[22px] bg-card px-4 py-2 text-left shadow-card"
				role="switch"
				aria-checked={withProfile}
				disabled={progress !== null}
				onclick={() => (withProfile = !withProfile)}
			>
				<span class="min-w-0">
					{b.profile}
					<span class="block text-xs text-muted">{b.profileHint}</span>
				</span>
				<span
					class={[
						'relative h-8 w-14 shrink-0 rounded-full transition-colors',
						withProfile ? 'bg-ink' : 'bg-line'
					]}
				>
					<span
						class={[
							'absolute top-1 left-1 size-6 rounded-full bg-card shadow-card transition-transform',
							withProfile && 'translate-x-6'
						]}
					></span>
				</span>
			</button>
			<button
				class="btn-primary"
				disabled={progress !== null || (plan.write.length === 0 && !withProfile)}
				onclick={restore}
			>
				{progress !== null && plan.write.length > 0
					? b.progress(progress, plan.write.length)
					: b.confirm}
			</button>
			<button class="btn-ghost mx-auto" disabled={progress !== null} onclick={() => (found = null)}
				>{b.cancel}</button
			>
		</div>
	{/if}
</BottomSheet>

<BottomSheet
	open={pending !== null}
	title={t.settings.data.replaceTitle}
	onclose={() => (pending = null)}
>
	{@const body = t.settings.data.replaceBody(pending?.label ?? '')}
	<div class="space-y-3 pb-2">
		<p class="px-1 text-[15px] leading-snug">
			{body.before}<b>{body.bold}</b>{body.after}
		</p>
		<button class="btn-primary" onclick={resetDemo}>{t.settings.data.replace}</button>
		<button class="btn-ghost mx-auto" onclick={() => (pending = null)}
			>{t.settings.data.keep}</button
		>
	</div>
</BottomSheet>
