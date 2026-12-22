<script lang="ts">
	// A Home widget. 'action' is full width, in three zones: the icon with the
	// main time; one grey line (what comes next); under a hairline today's number
	// on the left and the one-tap buttons on the right. More than that belongs on
	// the detail page. 'tile' is a half-width card. A tap on the card opens the detail
	// (a link, or `onopen`). Long-press starts arranging: a badge hides or shows
	// the widget and the grip on the right moves it.
	import { ChevronRight, GripVertical, Minus, Plus } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { TodayStat, WidgetDef } from '#lib/homeWidgets.ts';
	import { t } from '#lib/i18n.ts';
	import { longPress } from '#lib/longPress.ts';
	import Doodle from '../ui/Doodle.svelte';
	import Icon from '../ui/Icon.svelte';
	import MiniBars from './MiniBars.svelte';

	let {
		def,
		value,
		sub,
		counts,
		stat,
		bars,
		href,
		onopen,
		note,
		actions,
		aside,
		editing = false,
		hidden = false,
		lifted = false,
		onedit,
		ontoggle,
		ongrab
	}: {
		def: WidgetDef;
		value: string;
		/** One line; never wraps. On an action widget it is the grey line, unless `note` is given. */
		sub?: string;
		/** Wet and dirty counts, drawn with their icons before the sub. */
		counts?: { wet: number; dirty: number };
		/** Action widgets: today's number, left of the buttons. `lead` is how many times ("4×"). */
		stat?: TodayStat;
		/** The last 7 days, oldest first. */
		bars?: { a: number[]; b?: number[]; color: string; colorB?: string };
		/** Already resolved by the caller. */
		href?: string;
		onopen?: () => void;
		/** Action widgets: the grey line with something to act on (a deadline, a wake window); its <b> is dark. */
		note?: Snippet;
		/** Action widgets: the one-tap buttons, right of the stat. */
		actions?: Snippet;
		/** Tiles: a small control at the right of the value (e.g. the tummy ▶). */
		aside?: Snippet;
		editing?: boolean;
		hidden?: boolean;
		/** Being dragged. */
		lifted?: boolean;
		onedit?: () => void;
		ontoggle?: () => void;
		ongrab?: (e: PointerEvent) => void;
	} = $props();

	const label = $derived(`${def.title}: ${value}${sub ? `, ${sub}` : ''}`);
	const cover = 'absolute inset-0 rounded-[24px] transition-colors active:bg-card-2';
</script>

<div
	class={[
		'relative h-full rounded-[24px] bg-card p-3 shadow-card',
		editing && !hidden && !lifted && 'wiggle',
		hidden && 'opacity-55',
		lifted && 'z-10 scale-[1.03] shadow-lg ring-2 ring-ink/15'
	]}
	style:transition="transform 150ms"
>
	{#if editing || (!href && !onopen)}
		<div class={cover} {@attach onedit ? longPress(onedit) : undefined}></div>
	{:else if href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the caller -->
		<a {href} class={cover} aria-label={label} {@attach onedit ? longPress(onedit) : undefined}></a>
	{:else}
		<button
			class={cover}
			aria-label={label}
			onclick={onopen}
			{@attach onedit ? longPress(onedit) : undefined}
		></button>
	{/if}

	<div class="pointer-events-none relative">
		{#if def.kind === 'action'}
			<div class="flex items-center gap-2.5">
				<span class={['grid size-10 shrink-0 place-items-center rounded-[12px]', def.tint]}
					><Doodle name={def.doodle} size={34} /></span
				>
				<div class="min-w-0 flex-1">
					<div class="truncate text-[14px] leading-[18px] font-semibold">{def.title}</div>
					<div class="tnum truncate text-[22px] leading-[26px] font-semibold tracking-tight">
						{value}
					</div>
				</div>
				{#if bars && !editing}<MiniBars {...bars} />{/if}
				{#if !editing && (href || onopen)}<ChevronRight
						size={18}
						class="-mr-1 shrink-0 text-muted"
					/>{/if}
			</div>
			{#if note}
				<div
					class="tnum mt-2 text-[14px] leading-[20px] text-muted [&_b]:text-[15px] [&_b]:font-semibold [&_b]:text-ink"
				>
					{@render note()}
				</div>
			{:else if sub || counts}
				<div class="tnum mt-2 truncate text-[14px] leading-[20px] text-muted">
					{#if counts}<span class="mr-1 inline-flex items-center gap-0.5 align-[-3px] text-ink"
							><Icon name="wet" size={16} />{counts.wet}</span
						><span class="mr-1 inline-flex items-center gap-0.5 align-[-3px] text-ink"
							><Icon name="dirty" size={16} />{counts.dirty}</span
						>{#if sub}<span class="mr-1">·</span>{/if}{/if}{sub}
				</div>
			{/if}
			{#if stat || actions}
				<div class="-mx-3 mt-2.5 flex items-center gap-2.5 border-t border-line px-3 pt-2.5">
					<div class="min-w-0 flex-1">
						{#if stat}
							<p class="truncate text-[12px] leading-[16px] text-muted">{stat.label}</p>
							<p class="tnum flex items-center text-[15px] leading-[21px] font-semibold">
								{#if stat.counts}
									<span class="inline-flex items-center gap-1"
										><Icon name="wet" size={18} />{stat.counts.wet}</span
									>
									<span class="ml-2.5 inline-flex items-center gap-1"
										><Icon name="dirty" size={18} />{stat.counts.dirty}</span
									>
								{:else}
									<!-- how many times and how much, a short upright line between them -->
									{#if stat.lead}{stat.lead}<span class="mx-2 h-3.5 w-px shrink-0 bg-ink/20"
										></span>{/if}
									<span class="truncate">{stat.value}</span>
								{/if}
							</p>
						{/if}
					</div>
					{#if actions}
						<div class={['shrink-0', editing ? 'opacity-40' : 'pointer-events-auto']}>
							{@render actions()}
						</div>
					{/if}
				</div>
			{/if}
		{:else}
			<div class="flex items-center gap-2">
				<span class={['grid size-7 shrink-0 place-items-center rounded-[10px]', def.tint]}
					><Doodle name={def.doodle} size={23} /></span
				>
				<span class="min-w-0 flex-1 truncate text-[14px] leading-[18px] font-semibold"
					>{def.title}</span
				>
				{#if aside}
					<!-- keeps the row's height; the control itself hangs over the corner -->
					<span class="relative h-[18px] w-10 shrink-0">
						<span class={['absolute -top-1 -right-1', editing ? 'hidden' : 'pointer-events-auto']}
							>{@render aside()}</span
						>
					</span>
				{:else if !editing && (href || onopen)}<ChevronRight
						size={16}
						class="-mr-1 shrink-0 text-muted"
					/>{/if}
			</div>
			<div class="mt-2 min-w-0">
				<div class="tnum truncate text-[22px] leading-[26px] font-semibold tracking-tight">
					{value}
				</div>
				<div class="tnum mt-0.5 h-4 truncate text-[12px] leading-[16px] text-ink/75">
					{sub}
				</div>
			</div>
			{#if bars}
				<div class="mt-2"><MiniBars {...bars} height={20} /></div>
			{:else}
				<div class="mt-2 h-5"></div>
			{/if}
		{/if}
	</div>

	{#if editing}
		<button
			class={[
				// 32 px to see, 44 px to hit
				"absolute -top-1.5 -left-1.5 z-10 grid size-8 place-items-center rounded-full shadow-card after:absolute after:-inset-1.5 after:content-['']",
				hidden ? 'bg-accent text-accent-ink' : 'bg-ink text-bg'
			]}
			aria-label={hidden ? t.widgets.arrange.show(def.title) : t.widgets.arrange.hide(def.title)}
			onclick={ontoggle}
		>
			{#if hidden}<Plus size={16} strokeWidth={2.6} />{:else}<Minus
					size={16}
					strokeWidth={2.6}
				/>{/if}
		</button>
		{#if !hidden && ongrab}
			<button
				class={[
					'absolute right-1 z-10 grid w-11 touch-none place-items-center rounded-full text-muted active:bg-card-2',
					def.kind === 'action' ? 'top-3 h-11' : 'top-0.5 h-11'
				]}
				aria-label={t.widgets.arrange.move(def.title)}
				data-no-swipe
				onpointerdown={ongrab}
			>
				<GripVertical size={20} />
			</button>
		{/if}
	{/if}
</div>

<style>
	/* arranging: a small sway so it reads as "movable" (off with reduced motion) */
	.wiggle {
		animation: wiggle 0.36s ease-in-out infinite alternate;
	}
	@keyframes wiggle {
		from {
			transform: rotate(-0.4deg);
		}
		to {
			transform: rotate(0.4deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wiggle {
			animation: none;
		}
	}
</style>
