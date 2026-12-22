<script lang="ts">
	import { configured, sourceUrl } from '#lib/firebase.ts';
	import { t } from '#lib/i18n.ts';
	import { session } from '#lib/session.svelte.ts';
	import Doodle from './ui/Doodle.svelte';

	let busy = $state(false);
</script>

<div class="flex min-h-[85dvh] flex-col justify-between pt-10">
	<div>
		<div class="flex gap-2">
			<span class="grid size-16 place-items-center rounded-3xl bg-sleep-soft"
				><Doodle name="sleep" size={52} /></span
			>
			<span class="grid size-16 place-items-center rounded-3xl bg-feed-soft"
				><Doodle name="feed" size={52} /></span
			>
			<span class="grid size-16 place-items-center rounded-3xl bg-diaper-soft"
				><Doodle name="diaper" size={52} /></span
			>
		</div>
		<h1 class="mt-8 text-[34px] leading-tight font-semibold tracking-tight">
			{t.onboarding.login.title}
		</h1>
		<p class="mt-3 text-[17px] text-muted">
			{t.onboarding.login.lead}
		</p>
	</div>

	<div class="space-y-3 pb-6">
		{#if session.error}
			<p class="rounded-2xl bg-feed-soft p-3 text-sm">{session.error}</p>
		{/if}
		{#if configured}
			<button
				class="btn-primary h-16 text-lg"
				disabled={busy}
				onclick={async () => {
					busy = true;
					await session.signIn();
					busy = false;
				}}
			>
				<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
					<path
						fill="#FFC107"
						d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
					/>
					<path
						fill="#FF3D00"
						d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
					/>
					<path
						fill="#4CAF50"
						d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
					/>
					<path
						fill="#1976D2"
						d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
					/>
				</svg>
				{busy ? t.onboarding.login.signingIn : t.onboarding.login.signIn}
			</button>
			<button class="btn-ghost mx-auto" onclick={() => session.startDemo()}
				>{t.onboarding.login.demo}</button
			>
		{:else}
			<!-- no Firebase project in this build: the demo is all there is -->
			<p class="rounded-2xl bg-card-2 p-3 text-sm text-muted">{t.onboarding.login.noSignIn}</p>
			<button class="btn-primary h-16 text-lg" onclick={() => session.startDemo()}
				>{t.onboarding.login.demo}</button
			>
			{#if sourceUrl}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
				<a class="btn-ghost mx-auto" href={sourceUrl} rel="noopener">{t.onboarding.login.source}</a>
			{/if}
		{/if}
	</div>
</div>
