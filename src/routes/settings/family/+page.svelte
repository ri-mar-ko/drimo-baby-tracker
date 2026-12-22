<script lang="ts">
	// Family and sharing: who is in the family and in which role, invitations per
	// role, and read-only links to a report for a doctor or relatives. Parents
	// manage it; the others see who is here.
	import { Copy, Link2, Trash2, UserPlus } from '@lucide/svelte';
	import * as cloud from '#lib/cloud.ts';
	import { t } from '#lib/i18n.ts';
	import type { ReportTopic } from '#lib/components/ReportView.svelte';
	import { personColor } from '#lib/people.ts';
	import { dmy } from '#lib/report.ts';
	import { session } from '#lib/session.svelte.ts';
	import {
		TOPICS,
		createShare,
		listShares,
		revokeShare,
		shareUrl,
		type SharedReport
	} from '#lib/shares.ts';
	import { store } from '#lib/store.svelte.ts';
	import { MAX_OTHERS, MAX_PARENTS, ROLE_LABEL, type Member, type Role } from '#lib/types.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import BottomSheet from '#lib/components/ui/BottomSheet.svelte';

	const roles: { value: Role; text: string }[] = [
		{ value: 'parent', text: t.family.roles.parent },
		{ value: 'carer', text: t.family.roles.carer },
		{ value: 'viewer', text: t.family.roles.viewer }
	];
	const roleOf = (c: Member) => c.role ?? 'parent';
	const parents = $derived(store.members.filter((c) => roleOf(c) === 'parent').length);
	const others = $derived(store.members.length - parents);
	const full = (r: Role) => (r === 'parent' ? parents >= MAX_PARENTS : others >= MAX_OTHERS);
	/** Moving a member to `r` needs room only on the side they are not on yet. */
	const fullFor = (c: Member, r: Role) =>
		(r === 'parent') === (roleOf(c) === 'parent') ? false : full(r);
	const offline = () => typeof navigator !== 'undefined' && !navigator.onLine;
	const cloudMode = $derived(store.mode === 'cloud');

	// --- members ----------------------------------------------------------------

	let member = $state<Member | null>(null);
	// Removing locks the person out at once: the sheet asks again first.
	let confirmRemove = $state(false);
	function openMember(c: Member) {
		confirmRemove = false;
		member = c;
	}
	async function setRole(c: Member, role: Role) {
		member = null;
		if (!store.workspaceId || role === roleOf(c)) return;
		await cloud
			.setMemberRole(store.workspaceId, c.id, role)
			.catch(() => store.showToast(t.family.member.roleFailed));
	}
	async function remove(c: Member) {
		member = null;
		if (!store.workspaceId) return;
		await cloud
			.removeMember(store.workspaceId, c.id)
			.then(() => store.showToast(t.family.member.removed(c.name)))
			.catch(() => store.showToast(t.family.member.removeFailed));
	}

	// --- invitations ------------------------------------------------------------

	let inviteOpen = $state(false);
	let inviteLink = $state<string | null>(null);
	let inviting = $state(false);
	// No clipboard (an old browser, a blocked permission): the link stays on screen to copy by hand.
	const copy = (text: string) =>
		navigator.clipboard
			.writeText(text)
			.then(() => store.showToast(t.family.link.copied))
			.catch(() => store.showToast(t.family.link.copyFallback));

	async function invite(role: Role) {
		// Offline the write would wait for the signal with the spinner on.
		if (offline()) {
			inviteOpen = false;
			return store.showToast(t.family.invite.offline);
		}
		inviting = true;
		try {
			inviteLink = await session.invite(role);
		} catch (e) {
			console.error(e);
			store.showToast(t.family.invite.failed);
		} finally {
			inviting = false;
			inviteOpen = false;
		}
		if (!inviteLink) return;
		try {
			if (!navigator.share) return await copy(inviteLink);
			await navigator.share({
				title: store.baby.name,
				text: t.family.invite.shareText(ROLE_LABEL[role], store.baby.name),
				url: inviteLink
			});
		} catch (e) {
			// Share sheet dismissed is fine; refused (e.g. too long after the tap): copy it.
			// Either way the link stays visible below.
			if ((e as Error).name !== 'AbortError') await copy(inviteLink);
		}
	}

	// --- share links ------------------------------------------------------------

	let shares = $state<SharedReport[]>([]);
	const refresh = () =>
		listShares()
			.then((list) => (shares = list))
			.catch((e) => console.warn('shares', e));
	$effect(() => {
		if (store.canManage) refresh();
	});
	let shareOpen = $state(false);
	let period = $state<7 | 14 | 30>(14);
	let topics = $state<ReportTopic[]>(TOPICS.map((topic) => topic.value));
	let days = $state(7);
	let making = $state(false);
	const toggleTopic = (topic: ReportTopic) =>
		(topics = topics.includes(topic) ? topics.filter((x) => x !== topic) : [...topics, topic]);

	async function makeShare() {
		if (store.mode === 'cloud' && offline()) {
			shareOpen = false;
			return store.showToast(t.family.link.offline);
		}
		making = true;
		try {
			const token = await createShare(period, topics, days);
			shareOpen = false;
			await refresh();
			const url = shareUrl(token);
			if (navigator.share)
				await navigator
					.share({ title: t.family.link.shareTitle(store.baby.name), url })
					.catch(() => {});
			else await copy(url);
		} catch (e) {
			console.error(e);
			store.showToast(t.family.link.failed);
		} finally {
			making = false;
		}
	}
	// A doctor's link stops working at once: asked first.
	let revoking = $state<SharedReport | null>(null);
	async function revoke(token: string) {
		revoking = null;
		const ok = await revokeShare(token).then(
			() => true,
			() => false
		);
		await refresh();
		store.showToast(ok ? t.family.link.revoked : t.family.link.revokeFailed);
	}
	const chip = (on: boolean) => [
		'h-11 rounded-full px-4 text-sm font-medium',
		on ? 'bg-ink text-bg' : 'bg-card shadow-card'
	];
</script>

<PageHeader title={t.settings.pages.family} />

<div class="rounded-[28px] bg-card p-2 shadow-card">
	{#each store.members as c (c.id)}
		<!-- whoever started the family stays in it as a parent: nothing to change there
		     (unless an older version let them be made something else) -->
		{@const fixed = c.id === store.founder && roleOf(c) === 'parent'}
		{@const editable = store.canManage && cloudMode && c.id !== store.me && !fixed}
		<button
			class="flex min-h-14 w-full items-center gap-3 border-b border-line px-3 text-left last:border-0 enabled:active:bg-card-2"
			disabled={!editable}
			onclick={() => openMember(c)}
		>
			<span
				class={[
					'grid size-9 shrink-0 place-items-center rounded-full font-semibold text-accent-ink',
					personColor(c.id)
				]}>{c.initial}</span
			>
			<span class="min-w-0 flex-1">
				<span class="block truncate">{c.id === store.me ? t.family.me(c.name) : c.name}</span>
				<span class="block text-xs text-muted">{ROLE_LABEL[roleOf(c)]}</span>
			</span>
			{#if editable}<span class="text-xs text-muted">{t.family.edit}</span>{/if}
		</button>
	{/each}
</div>
<p class="mt-2 px-3 text-xs text-muted">
	{t.family.limits(MAX_PARENTS, MAX_OTHERS)}
</p>

{#if store.mode === 'demo'}
	<h2 class="mt-6 mb-2 px-2 text-sm font-medium text-muted">{t.family.demoTitle}</h2>
	<div class="flex gap-2">
		{#each roles as r (r.value)}
			<button
				class={[...chip(store.demoRole === r.value), 'min-w-0 flex-1 px-1']}
				onclick={() => (store.demoRole = r.value)}>{ROLE_LABEL[r.value]}</button
			>
		{/each}
	</div>
	<p class="mt-2 px-3 text-xs text-muted">
		{t.family.demoNote}
	</p>
{/if}

{#if store.canManage}
	<h2 class="mt-6 mb-2 px-2 text-sm font-medium text-muted">{t.family.invite.title}</h2>
	<div class="rounded-[28px] bg-card p-2 shadow-card">
		{#if cloudMode}
			<button
				class="flex h-14 w-full items-center gap-3 px-3 text-left font-medium"
				disabled={inviting}
				onclick={() => (inviteOpen = true)}
			>
				<UserPlus size={20} />
				{inviting ? t.family.invite.creating : t.family.invite.button}
			</button>
			{#if inviteLink}
				<div class="mx-2 mb-2 rounded-2xl bg-card-2 p-3 text-xs">
					<p class="text-muted">
						{t.family.invite.linkNote}
					</p>
					<p class="mt-1 font-medium break-all select-all">{inviteLink}</p>
					<button
						class="mt-1 -mb-1 flex h-11 items-center gap-1.5 font-semibold"
						onclick={() => copy(inviteLink!)}
					>
						<Copy size={14} />
						{t.family.invite.copy}
					</button>
				</div>
			{/if}
		{:else}
			<p class="px-3 py-3 text-sm text-muted">{t.family.invite.notInDemo}</p>
		{/if}
	</div>

	<h2 class="mt-6 mb-2 px-2 text-sm font-medium text-muted">{t.family.link.title}</h2>
	<div class="rounded-[28px] bg-card p-2 shadow-card">
		<button
			class="flex h-14 w-full items-center gap-3 px-3 text-left font-medium"
			onclick={() => (shareOpen = true)}
		>
			<Link2 size={20} />
			{t.family.link.create}
		</button>
		{#each shares as s (s.token)}
			{@const expired = s.expiresAt < Date.now()}
			<div class="flex min-h-14 items-center gap-2 border-t border-line px-3 py-2">
				<span class="min-w-0 flex-1">
					<span class="tnum block text-[15px]">
						{t.family.link.days(s.report.length)} · {s.topics.length === TOPICS.length
							? t.family.link.allTopics
							: TOPICS.filter((topic) => s.topics.includes(topic.value))
									.map((topic) => topic.label.split(',')[0].toLowerCase())
									.join(', ')}
					</span>
					<span class={['tnum block text-xs', expired ? 'text-feed' : 'text-muted']}>
						{t.family.link.createdOn(dmy(s.createdAt))} · {expired
							? t.family.link.expired
							: t.family.link.validUntil(dmy(s.expiresAt))}
					</span>
				</span>
				{#if !expired}
					<button
						class="grid size-11 shrink-0 place-items-center rounded-full active:bg-card-2"
						aria-label={t.family.link.copy}
						onclick={() => copy(shareUrl(s.token))}><Copy size={18} /></button
					>
				{/if}
				<button
					class="grid size-11 shrink-0 place-items-center rounded-full text-feed active:bg-card-2"
					aria-label={t.family.link.revoke}
					onclick={() => (revoking = s)}><Trash2 size={18} /></button
				>
			</div>
		{/each}
	</div>
	<p class="mt-2 px-3 text-xs text-muted">
		{t.family.link.note}
	</p>
{:else}
	<p class="mt-4 px-3 text-sm text-muted">{t.family.link.parentsOnly}</p>
{/if}

<BottomSheet
	open={inviteOpen}
	title={t.family.invite.sheetTitle}
	onclose={() => (inviteOpen = false)}
>
	<div class="space-y-2 pb-2">
		{#each roles as r (r.value)}
			<button
				class="w-full rounded-[22px] bg-card p-4 text-left shadow-card disabled:opacity-40"
				disabled={inviting || full(r.value)}
				onclick={() => invite(r.value)}
			>
				<div class="text-[17px] font-semibold">{ROLE_LABEL[r.value]}</div>
				<div class="mt-0.5 text-sm leading-snug text-muted">
					{full(r.value) ? t.family.invite.full : r.text}
				</div>
			</button>
		{/each}
	</div>
</BottomSheet>

<BottomSheet open={member !== null} title={member?.name ?? ''} onclose={() => (member = null)}>
	{#if member}
		{@const m = member}
		{#if confirmRemove}
			{@const confirm = t.family.member.confirm(m.name)}
			<div class="space-y-3 pb-2">
				<p class="px-1 text-[15px] leading-snug">
					{confirm.before}<b>{confirm.bold}</b>{confirm.after}
				</p>
				<button class="btn-primary" onclick={() => remove(m)}>
					<Trash2 size={18} />
					{t.family.member.remove}
				</button>
				<button class="btn-ghost mx-auto" onclick={() => (confirmRemove = false)}
					>{t.family.member.keep}</button
				>
			</div>
		{:else}
			<div class="space-y-2 pb-2">
				{#each roles as r (r.value)}
					{@const on = roleOf(m) === r.value}
					<button
						class={[
							'w-full rounded-[22px] p-4 text-left disabled:opacity-40',
							on ? 'bg-ink text-bg' : 'bg-card shadow-card'
						]}
						disabled={!on && fullFor(m, r.value)}
						aria-pressed={on}
						onclick={() => setRole(m, r.value)}
					>
						<div class="text-[17px] font-semibold">{ROLE_LABEL[r.value]}</div>
						<div class={['mt-0.5 text-sm leading-snug', !on && 'text-muted']}>{r.text}</div>
					</button>
				{/each}
				<button
					class="flex h-14 w-full items-center justify-center gap-2 rounded-full font-semibold text-feed"
					onclick={() => (confirmRemove = true)}
				>
					<Trash2 size={18} />
					{t.family.member.removeFromFamily}
				</button>
				<p class="px-1 text-xs leading-snug text-muted">
					{t.family.member.removeNote}
				</p>
			</div>
		{/if}
	{/if}
</BottomSheet>

<BottomSheet
	open={revoking !== null}
	title={t.family.link.revokeTitle}
	onclose={() => (revoking = null)}
>
	{#if revoking}
		{@const s = revoking}
		<div class="space-y-3 pb-2">
			<p class="px-1 text-[15px] leading-snug">
				{t.family.link.revokeBody(dmy(s.createdAt))}
			</p>
			<button class="btn-primary" onclick={() => revoke(s.token)}>
				<Trash2 size={18} />
				{t.family.link.revoke}
			</button>
			<button class="btn-ghost mx-auto" onclick={() => (revoking = null)}
				>{t.family.link.keepValid}</button
			>
		</div>
	{/if}
</BottomSheet>

<BottomSheet open={shareOpen} title={t.family.link.title} onclose={() => (shareOpen = false)}>
	<div class="space-y-4 pb-2">
		<div>
			<div class="mb-2 px-1 text-sm text-muted">{t.family.link.period}</div>
			<div class="flex gap-2">
				{#each [7, 14, 30] as const as p (p)}
					<button class={[...chip(period === p), 'flex-1']} onclick={() => (period = p)}
						>{t.family.link.days(p)}</button
					>
				{/each}
			</div>
		</div>
		<div>
			<div class="mb-2 px-1 text-sm text-muted">{t.family.link.contents}</div>
			<div class="flex flex-wrap gap-2">
				{#each TOPICS as topic (topic.value)}
					<button
						class={chip(topics.includes(topic.value))}
						aria-pressed={topics.includes(topic.value)}
						onclick={() => toggleTopic(topic.value)}>{topic.label}</button
					>
				{/each}
			</div>
		</div>
		<div>
			<div class="mb-2 px-1 text-sm text-muted">{t.family.link.valid}</div>
			<div class="flex gap-2">
				{#each [1, 7, 30] as d (d)}
					<button class={[...chip(days === d), 'flex-1']} onclick={() => (days = d)}
						>{t.family.link.days(d)}</button
					>
				{/each}
			</div>
		</div>
		<button class="btn-primary" disabled={making || topics.length === 0} onclick={makeShare}>
			{making ? t.family.link.creating : t.family.link.createAndSend}
		</button>
		<p class="px-1 text-xs leading-snug text-muted">
			{t.family.link.sheetNote}
		</p>
	</div>
</BottomSheet>
