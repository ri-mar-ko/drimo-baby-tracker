<script lang="ts">
	// Appearance: light, dark, or Auto. Auto is dark in the baby's night unless this
	// phone has its own hours (in winter it is dark long before the baby's night).
	import { Baby, ChevronRight, Clock, Moon, Sun, SunMoon } from '@lucide/svelte';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import BottomSheet from './ui/BottomSheet.svelte';

	let sheet = $state(false);
	const themes = [
		{ value: 'auto', label: t.settings.theme.auto, icon: SunMoon },
		{ value: 'light', label: t.settings.theme.light, icon: Sun },
		{ value: 'dark', label: t.settings.theme.dark, icon: Moon }
	] as const;
	const hh = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
	const own = $derived(store.darkHours);

	function toggleOwn() {
		// Own hours start from the baby's night; the parents change them.
		store.setDarkHours(
			own ? null : { start: store.baby.nightStartHour, end: store.baby.nightEndHour }
		);
	}
</script>

<div class="overflow-hidden rounded-[28px] bg-card p-2 shadow-card">
	<div class="p-2">
		<div class="flex rounded-full bg-card-2 p-1" role="tablist">
			{#each themes as th (th.value)}
				<button
					role="tab"
					aria-selected={store.theme === th.value}
					class={[
						'flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors',
						store.theme === th.value ? 'bg-card text-ink shadow-card' : 'text-muted'
					]}
					onclick={() => store.setTheme(th.value)}
				>
					<th.icon size={17} />
					{th.label}
				</button>
			{/each}
		</div>
	</div>
	{#if store.theme === 'auto'}
		<div class="border-t border-line">
			<!-- the switch keeps its place; only the line under it changes -->
			<button
				class="flex min-h-14 w-full items-center justify-between gap-3 border-b border-line px-3 py-2 text-left active:bg-card-2"
				role="switch"
				aria-checked={!!own}
				onclick={toggleOwn}
			>
				<span>{t.settings.theme.ownHours}</span>
				<span
					class={[
						'relative h-8 w-14 shrink-0 rounded-full transition-colors',
						own ? 'bg-ink' : 'bg-line'
					]}
				>
					<span
						class={[
							'absolute top-1 left-1 size-6 rounded-full bg-card shadow-card transition-transform',
							own && 'translate-x-6'
						]}
					></span>
				</span>
			</button>
			{#if own}
				<button
					class="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left active:bg-card-2"
					onclick={() => (sheet = true)}
				>
					<span class="grid size-9 shrink-0 place-items-center rounded-full bg-card-2">
						<Clock size={18} />
					</span>
					<span class="min-w-0 flex-1">{t.settings.theme.darkLook}</span>
					<span class="flex shrink-0 items-center gap-1">
						<b class="tnum font-semibold">{hh(own.start)} – {hh(own.end)}</b>
						<ChevronRight size={16} class="text-muted" />
					</span>
				</button>
			{:else}
				<div class="flex min-h-14 items-center gap-3 px-3 py-2">
					<span class="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--c-night)]/20">
						<Baby size={18} />
					</span>
					<span class="min-w-0 flex-1"
						>{t.settings.theme.darkLook}<span class="block text-xs text-muted"
							>{t.settings.theme.inBabyNight}</span
						></span
					>
					<b class="tnum shrink-0 pr-5 font-semibold"
						>{hh(store.baby.nightStartHour)} – {hh(store.baby.nightEndHour)}</b
					>
				</div>
			{/if}
		</div>
	{/if}
</div>
<p class="mt-2 px-3 text-xs text-muted">
	{store.theme !== 'auto'
		? t.settings.theme.noteFixed
		: own
			? t.settings.theme.noteOwn
			: t.settings.theme.noteAuto}
</p>

<BottomSheet open={sheet} title={t.settings.theme.darkLook} onclose={() => (sheet = false)}>
	{#if own}
		<div class="space-y-4 pb-2">
			{#each [{ key: 'start', label: t.settings.theme.from, hours: [15, 16, 17, 18, 19, 20, 21] }, { key: 'end', label: t.settings.theme.to, hours: [4, 5, 6, 7, 8, 9, 10] }] as const as g (g.key)}
				<div>
					<div class="mb-2 px-1 text-sm text-muted">{g.label}</div>
					<div class="grid grid-cols-7 gap-1">
						{#each g.hours as hour (hour)}
							<button
								class={[
									'tnum h-12 rounded-2xl text-[15px] font-medium',
									own[g.key] === hour ? 'bg-ink text-bg' : 'bg-card shadow-card'
								]}
								onclick={() => store.setDarkHours({ ...own, [g.key]: hour })}>{hour}</button
							>
						{/each}
					</div>
				</div>
			{/each}
			<p class="px-1 text-xs leading-snug text-muted">
				{t.settings.theme.sheetNote}
			</p>
		</div>
	{/if}
</BottomSheet>
