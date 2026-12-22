<script lang="ts">
	// Photo: a photo from the phone (cropped to a small square), an emoji, or the
	// initial. Nothing is stored until Save; the partner sees it after that.
	import { ImagePlus } from '@lucide/svelte';
	import { EMOJI_PREFIX, avatarEmoji, avatarEmojis, avatarFromFile } from '#lib/avatar.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import BabyAvatar from './BabyAvatar.svelte';
	import BottomSheet from './ui/BottomSheet.svelte';

	let { open, onclose }: { open: boolean; onclose: () => void } = $props();

	/** What is saved, each time the sheet opens; a pick overrides it. undefined = the initial. */
	let draft = $derived.by<string | undefined>(() => {
		void open;
		return store.baby.avatar;
	});
	let busy = $state(false);
	let failed = $state(false);

	function close() {
		failed = false;
		onclose();
	}

	const emoji = $derived(avatarEmoji(draft));
	const isPhoto = $derived(!!draft && !emoji);

	async function choose(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file) return;
		busy = true;
		failed = false;
		try {
			draft = await avatarFromFile(file);
		} catch (err) {
			console.error(err);
			failed = true;
		}
		busy = false;
	}

	function save(value: string | undefined) {
		if (value) store.baby.avatar = value;
		else delete store.baby.avatar;
		store.saveProfile();
		close();
	}
</script>

<BottomSheet {open} title={t.babyProfile.photo} onclose={close}>
	<div class="space-y-4">
		<div class="grid place-items-center py-2">
			<BabyAvatar name={store.baby.name} size={120} src={draft} />
		</div>

		<label
			class={[
				'flex h-14 w-full items-center justify-center gap-2 rounded-full bg-card font-semibold shadow-card active:bg-card-2',
				busy && 'opacity-50'
			]}
		>
			<ImagePlus size={20} />
			{busy
				? t.babyProfile.avatar.preparing
				: isPhoto
					? t.babyProfile.avatar.chooseOther
					: t.babyProfile.avatar.choose}
			<input type="file" accept="image/*" class="sr-only" disabled={busy} onchange={choose} />
		</label>
		{#if failed}
			<p class="px-1 text-sm text-muted">{t.babyProfile.avatar.failed}</p>
		{/if}

		<div>
			<div class="mb-2 px-1 text-sm text-muted">{t.babyProfile.avatar.orPicture}</div>
			<div class="grid grid-cols-6 gap-1.5">
				<button
					class={[
						'h-12 rounded-2xl text-lg font-semibold',
						!draft ? 'bg-ink text-bg' : 'bg-card shadow-card'
					]}
					aria-label={t.babyProfile.avatar.initial}
					aria-pressed={!draft}
					onclick={() => (draft = undefined)}
					>{([...store.baby.name.trim()][0] ?? '?').toUpperCase()}</button
				>
				{#each avatarEmojis as e (e)}
					<button
						class={['h-12 rounded-2xl text-2xl', emoji === e ? 'bg-ink' : 'bg-card shadow-card']}
						aria-pressed={emoji === e}
						onclick={() => (draft = EMOJI_PREFIX + e)}>{e}</button
					>
				{/each}
			</div>
		</div>

		<button class="btn-primary" disabled={busy} onclick={() => save(draft)}>{t.common.save}</button>
		{#if store.baby.avatar}
			<button class="btn-ghost mx-auto -mt-2" onclick={() => save(undefined)}
				>{t.babyProfile.avatar.remove}</button
			>
		{/if}
	</div>
</BottomSheet>
