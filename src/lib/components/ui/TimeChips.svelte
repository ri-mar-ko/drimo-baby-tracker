<script lang="ts">
	// "When did it happen?" chips: −5 −1 Now +1 +5 step from the time shown
	// and can be tapped repeatedly (−5 −1 −1 = 7 min earlier), never into the
	// future; or a custom time and day. Editing a saved entry steps from its time.
	// The chip after "Now" opens the wheels: "Other time" on a new entry, the time
	// itself once there is one (a saved entry, a running timer's start).
	// For the start of something with a length, pass `end` and `lasts`: "Now"
	// then means it just ended, and the end never lands in the future.
	// The day is always shown on a chip with a calendar icon; a tap on it opens
	// a month to pick the day from. "Other time" opens only the wheels.
	// Nothing opens by itself.
	import { clock } from '#lib/clock.svelte.ts';
	import {
		HOUR,
		MIN,
		addDays,
		atTime,
		dayShort,
		duration,
		onDay,
		startOfDay,
		time
	} from '#lib/format.ts';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';
	import { ArrowRight, CalendarDays } from '@lucide/svelte';
	import MonthGrid from './MonthGrid.svelte';
	import TimeWheels from './TimeWheels.svelte';

	let {
		value = $bindable(),
		label,
		followNow = false,
		end,
		lasts = 0,
		onend,
		running = false
	}: {
		value: number;
		label?: string;
		/** New entries: while "Now" is selected, keep `value` at the current
		 *  time, so it means the moment of saving, not of opening the sheet. */
		followNow?: boolean;
		/** Where it ends, shown on the label line. */
		end?: number;
		/** Length in ms; "now" for the start is this long ago. */
		lasts?: number;
		/** With it the end can be tapped and set too; the host changes the length. */
		onend?: (end: number) => void;
		/** The start of a running timer: always today or last night, so no day to pick. "Now" restarts it from zero. */
		running?: boolean;
	} = $props();

	const latest = () => Date.now() - lasts;
	/**
	 * The day was chosen (or the entry is from an earlier day): a time set on the
	 * wheels stays on the day shown. Otherwise the day follows from the time: the
	 * latest such time up to now, so 23:50 typed at 00:40 is yesterday.
	 */
	let pinned = $state(Date.now() - value >= 12 * HOUR);

	/** now: follows the clock; stepped: moved with the ± chips; custom: typed in. */
	let mode = $state<'now' | 'stepped' | 'custom'>(
		Math.round((latest() - value) / MIN) < 1 ? 'now' : 'custom'
	);

	$effect(() => {
		const limit = clock.now - lasts;
		// A minute of grace: saved lengths are rounded, don't nudge an unchanged entry.
		if ((followNow && mode === 'now') || value > limit + MIN) value = limit;
	});

	function now() {
		mode = 'now';
		pinned = false;
		value = latest();
	}

	function step(min: number) {
		tick();
		// The first step after "Now" starts from this moment, not from when the sheet opened.
		const next = (mode === 'now' && !fixed ? latest() : value) + min * MIN;
		// Reaching the present (or past it) is just "Now" again.
		if (next >= latest() - 30_000) return now();
		value = next;
		mode = 'stepped';
	}

	// "Other time" opens the app's own wheels under the chips (not the phone's
	// clock); the calendar chip opens the day row. Both stay shut until asked for.
	let picking = $state<'start' | 'end' | null>(null);
	let dayOpen = $state(false);

	function custom(h: number, m: number) {
		const at0 = Date.now();
		let at: number;
		if (pinned) at = atTime(value, h, m);
		else {
			// Decided from the present each time, so scrolling past "now" on the
			// wheels and back doesn't strand the entry on yesterday.
			at = atTime(at0, h, m);
			if (at > at0 + MIN) at = addDays(at, -1);
		}
		value = Math.min(at, at0 - lasts);
		mode = 'custom';
	}

	/** Another day, the same clock time; today can't pass the present. */
	function setDay(d: number) {
		const next = onDay(d, value);
		if (next >= latest() - 30_000) return now();
		value = next;
		pinned = d !== startOfDay(Date.now());
		mode = 'custom';
	}

	/** The picker opens under the chips: bring it into view when the sheet is long. */
	function reveal(node: HTMLElement) {
		requestAnimationFrame(() => node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	}

	/** The end was set on the wheels: the latest such time after the start, not in the future. */
	function customEnd(h: number, m: number) {
		if (end === undefined || !onend) return;
		const from = Math.floor(value / MIN) * MIN;
		let at = atTime(from, h, m);
		if (at <= from) at = addDays(at, 1);
		if (at > Date.now() + MIN) return;
		// The start stays where it is: no longer "it just ended", which would
		// pull the start along and put the end back on now.
		if (mode === 'now') mode = 'stepped';
		// Whole minutes on both ends, or the length the host derives is off by one.
		value = Math.floor(value / MIN) * MIN;
		onend(at);
	}

	// A time that already stands (a running timer's start, a saved entry): the
	// time chip always says it and follows every step; "Now" is only lit while
	// the time is this minute. A new entry has no time yet until one is chosen,
	// so its chip says "Other time".
	const fixed = $derived(!followNow);
	const atNow = $derived(clock.now - lasts - value < MIN);
	const nowLit = $derived(fixed ? atNow : mode === 'now');
	const timeLit = $derived(fixed ? !atNow : mode === 'custom');
	const hhmm = $derived(time(value));
	const day = $derived(dayShort(value, clock.now));
	const otherDay = $derived(startOfDay(value) !== startOfDay(clock.now));
	// While stepping: how long ago the chosen time is, to follow the taps.
	const ago = $derived(
		end === undefined &&
			mode === 'stepped' &&
			clock.now - value >= MIN &&
			clock.now - value < 6 * HOUR
			? duration(clock.now - value)
			: null
	);
</script>

<!-- the day it lands on: always shown; a tap opens the day row. A running timer
     started today or last night: its day is only shown when it isn't today. -->
{#snippet dayChip()}
	{#if running}
		{#if otherDay}<span class="text-[13px] font-medium text-muted">{day}</span>{/if}
	{:else}
		<button
			class="-my-1 flex h-11 shrink-0 items-center"
			aria-label={t.ui.changeDay(day)}
			aria-expanded={dayOpen}
			onclick={() => (dayOpen = !dayOpen)}
		>
			<span
				class={[
					'flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold',
					dayOpen
						? 'bg-ink text-bg'
						: otherDay
							? 'bg-accent text-accent-ink'
							: 'bg-card shadow-card'
				]}
			>
				<CalendarDays size={14} aria-hidden="true" />
				<span class="first-letter:uppercase">{day}</span>
			</span>
		</button>
	{/if}
{/snippet}

<div>
	{#if label}
		{#if end === undefined}
			<div class="mb-2 flex min-h-9 items-center justify-between gap-2 text-sm">
				<span class="shrink-0 text-muted">{label}</span>
				<span class="flex min-w-0 items-center gap-2">
					{#if ago}<span class="tnum truncate text-muted">{t.ui.timeChips.ago(ago)}</span>{/if}
					{@render dayChip()}
					<!-- a running timer's start is on the time chip below and on its timer -->
					{#if !running}<span class="tnum text-[15px] font-semibold">{hhmm}</span>{/if}
				</span>
			</div>
		{:else}
			<!-- start → end: a tap on either opens the wheels for it; the chips move the start -->
			<div class="mb-1 flex min-h-9 items-center px-1">{@render dayChip()}</div>
			<div class="mb-3 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
				<button
					class={[
						'rounded-2xl px-2 py-1 text-left',
						picking === 'start' ? 'bg-card shadow-card' : 'active:bg-card'
					]}
					aria-expanded={picking === 'start'}
					onclick={() => (picking = picking === 'start' ? null : 'start')}
				>
					<span class="block text-[13px] text-muted">{label}</span>
					<span class="tnum block text-[22px] leading-tight font-semibold">{hhmm}</span>
				</button>
				<ArrowRight size={18} class="mb-2 text-muted" aria-hidden="true" />
				<button
					class={[
						'rounded-2xl px-2 py-1 text-right',
						picking === 'end' ? 'bg-card shadow-card' : onend && 'active:bg-card'
					]}
					disabled={!onend}
					aria-expanded={picking === 'end'}
					onclick={() => (picking = picking === 'end' ? null : 'end')}
				>
					<span class="block text-[13px] text-muted">{t.common.end}</span>
					<span class="tnum block text-[22px] leading-tight font-semibold">{time(end)}</span>
				</button>
			</div>
		{/if}
	{/if}
	<!-- six chips share the row evenly, no scrolling -->
	{#snippet stepChip(min: number)}
		<button
			class="tnum h-11 min-w-0 flex-1 rounded-full bg-card px-1 text-[15px] font-medium whitespace-nowrap text-ink shadow-card transition-transform active:scale-95 active:bg-card-2"
			onclick={() => step(min)}
			aria-label={min < 0 ? t.ui.timeChips.earlier(-min) : t.ui.timeChips.later(min)}
		>
			{min < 0 ? `−${-min}` : `+${min}`}
		</button>
	{/snippet}
	<div class="flex gap-1.5">
		{@render stepChip(-5)}
		{@render stepChip(-1)}
		<button
			class={[
				'h-11 min-w-0 flex-[1.3] rounded-full px-1 text-sm font-medium whitespace-nowrap transition-colors',
				nowLit ? 'bg-ink text-bg' : 'bg-card text-ink shadow-card'
			]}
			onclick={now}
		>
			{t.common.now}
		</button>
		<button
			class={[
				'tnum h-11 min-w-0 flex-[1.5] rounded-full px-1 text-sm font-medium whitespace-nowrap',
				// filled: a time was set here; ringed: open, while "Now" still holds
				timeLit
					? 'bg-ink text-bg'
					: picking === 'start'
						? 'bg-card text-ink ring-2 ring-ink'
						: 'bg-card text-ink shadow-card'
			]}
			aria-expanded={picking === 'start'}
			aria-label={fixed ? t.ui.timeChips.changeTime(label ?? t.ui.timeChips.time, hhmm) : undefined}
			onclick={() => (picking = picking === 'start' ? null : 'start')}
		>
			{fixed || mode === 'custom' ? hhmm : t.common.otherTime}
		</button>
		{@render stepChip(1)}
		{@render stepChip(5)}
	</div>
	{#if dayOpen && !running}
		<!-- the month, straight away: the day arrows are already in Journal -->
		<div class="mt-3 scroll-mb-24 rounded-[24px] bg-card-2/60 p-3" {@attach reveal}>
			<MonthGrid
				{value}
				onselect={(d) => {
					dayOpen = false;
					setDay(d);
				}}
			/>
		</div>
	{/if}
	{#if picking === 'start'}
		<div class="mt-3 scroll-mb-24" {@attach reveal}>
			<TimeWheels
				hour={new Date(value).getHours()}
				minute={new Date(value).getMinutes()}
				label={label ?? t.ui.timeChips.time}
				onpick={custom}
			/>
		</div>
	{:else if picking === 'end' && end !== undefined}
		<div class="mt-3 scroll-mb-24" {@attach reveal}>
			<TimeWheels
				hour={new Date(end).getHours()}
				minute={new Date(end).getMinutes()}
				label={t.common.end}
				onpick={customEnd}
			/>
		</div>
	{/if}
</div>
