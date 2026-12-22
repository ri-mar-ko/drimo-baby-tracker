<script lang="ts">
	// The frame every live card shares: the breathing border, the icon, since
	// when it runs (a tap fixes the start), the timer and the pencil on top, the
	// card's own controls in between, and today's number at the bottom.
	import { clock as stopwatch } from '#lib/format.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import type { TodayStat } from '#lib/homeWidgets.ts';
	import { ChevronRight, Pencil } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import Doodle from '../../ui/Doodle.svelte';
	import TimeChips from '../../ui/TimeChips.svelte';

	let {
		kind,
		bg,
		glow,
		resting = false,
		dot,
		since,
		editStart,
		elapsed,
		edit,
		start,
		setStart,
		startLabel,
		stat,
		href,
		children
	}: {
		/** The icon, and the sheet the pencil opens. */
		kind: 'sleep' | 'feed' | 'tummy';
		/** The card's colour, and the colour its border breathes in. */
		bg: string;
		glow: string;
		/** Paused: the border rests. */
		resting?: boolean;
		/** The small dot before "since". */
		dot: ClassValue;
		since: string;
		/** Label of the "since" button. */
		editStart: string;
		/** What the big timer shows. */
		elapsed: number;
		/** Label of the pencil. */
		edit: string;
		/** The start the chips show and set. */
		start: number;
		setStart: (v: number) => void;
		startLabel: string;
		/** Sleep and feed: today's number, as on the widget this card stands in for. */
		stat?: TodayStat;
		/** The detail page of this type, already resolved by the caller. */
		href?: string;
		children: Snippet;
	} = $props();

	// A tap on "since 14:41" opens the chips right in the card: the timer was started late.
	// A viewer can't change it, so it doesn't look tappable there.
	let fixStart = $state(false);
	const startBtn =
		'-mx-1.5 flex items-center gap-2 rounded-full px-1.5 py-0.5 text-sm font-medium underline decoration-dotted underline-offset-4 active:bg-card/70 disabled:no-underline disabled:active:bg-transparent';
	const todayRow =
		'-mx-2 mt-3 -mb-2 flex items-center gap-2 rounded-2xl px-2 py-2 active:bg-card/60';
</script>

<div class={['live rounded-[28px]', bg, 'p-5', resting && 'resting']} style:--glow={glow}>
	<div class="flex items-center gap-3">
		<span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-card/70">
			<Doodle name={kind} size={40} />
		</span>
		<div class="min-w-0 flex-1">
			<button
				class={startBtn}
				aria-expanded={fixStart}
				disabled={!store.canLog}
				aria-label={editStart}
				onclick={() => (fixStart = !fixStart)}
			>
				<span class={dot}></span>
				{since}
			</button>
			<div class="tnum mt-0.5 text-[38px] leading-none font-semibold tracking-tight">
				{stopwatch(elapsed)}
			</div>
		</div>
		<!-- fix the start time (the timer was started late), the side or the minutes -->
		<button
			class={[
				'-mt-1 -mr-1 grid size-11 shrink-0 place-items-center self-start rounded-full bg-card/70 active:bg-card',
				!store.canLog && 'hidden'
			]}
			onclick={() => ui.open(kind)}
			aria-label={edit}
		>
			<Pencil size={17} />
		</button>
	</div>

	{#if fixStart}
		<div class="mt-3">
			<TimeChips bind:value={() => start, setStart} label={startLabel} />
		</div>
	{/if}

	{@render children()}

	<!-- Today's number and the way into the detail: the widget is hidden while its
	     card runs, and the stats should not be. -->
	{#if stat && href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the caller -->
		<a {href} class={todayRow}>
			<span class="min-w-0 flex-1">
				<span class="block truncate text-[12px] leading-[16px] text-muted">{stat.label}</span>
				<span class="tnum flex items-center text-[15px] leading-[21px] font-semibold">
					{#if stat.lead}{stat.lead}<span class="mx-2 h-3.5 w-px shrink-0 bg-ink/20"></span>{/if}
					<span class="truncate">{stat.value}</span>
				</span>
			</span>
			<span class="text-[13px] font-medium text-muted">{t.live.overview}</span>
			<ChevronRight size={18} class="-mr-1 shrink-0 text-muted" />
		</a>
	{/if}
</div>

<style>
	/* "Running": the border slowly breathes in the card's colour (--glow). */
	.live {
		animation: breathe 3s ease-in-out infinite;
	}
	.live.resting {
		animation: none;
	}
	@keyframes breathe {
		0%,
		100% {
			box-shadow:
				inset 0 0 0 2px color-mix(in oklab, var(--glow) 45%, transparent),
				0 0 0 0 transparent;
		}
		50% {
			box-shadow:
				inset 0 0 0 3px var(--glow),
				0 0 22px 2px color-mix(in oklab, var(--glow) 40%, transparent);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.live {
			animation: none;
			box-shadow: inset 0 0 0 2px var(--glow);
		}
	}
</style>
