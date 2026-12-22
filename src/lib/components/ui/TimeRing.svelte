<script lang="ts">
	// Sleep start/end on a zoomed ring: only the hours around the sleep (an
	// hour either side, at least 4 h) are spread over a 270° gauge, so a
	// 5-minute step is several times bigger than on a 24 h dial. Works in real
	// timestamps, so there's no guessing which day a time belongs to. The
	// window stays put while dragging; drag to the edge and let go to go further.
	// Under the ring: a tap on either time opens the wheels for it, a tap on the
	// length in the middle sets how long it lasted, and the calendar chip opens
	// the day row, which moves the whole sleep to another day.
	import { clock } from '#lib/clock.svelte.ts';
	import {
		HOUR,
		MIN,
		addDays,
		atTime,
		dayHint,
		dayShort,
		duration,
		onDay,
		startOfDay,
		time
	} from '#lib/format.ts';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';
	import { CalendarDays, Pencil } from '@lucide/svelte';
	import MonthGrid from './MonthGrid.svelte';
	import Icon from './Icon.svelte';
	import TimeWheels from './TimeWheels.svelte';

	let {
		start = $bindable(),
		end = $bindable(),
		reference,
		others = [],
		nudges = true
	}: {
		start: number;
		end: number;
		/** Now, or the end of the selected day; the wake-up nudges count back from it. */
		reference: number;
		others?: { start: number; end: number }[];
		nudges?: boolean;
	} = $props();

	const SIZE = 280;
	const C = SIZE / 2;
	const R = 108;
	const A0 = 135; // degrees, bottom left, clockwise
	const SWEEP = 270;
	const STEP = 5 * MIN;

	function fit(s: number, e: number) {
		let from = Math.floor((s - HOUR) / HOUR) * HOUR;
		let to = Math.ceil((e + HOUR) / HOUR) * HOUR;
		if (to - from < 4 * HOUR) {
			const pad = Math.ceil((4 * HOUR - (to - from)) / 2 / HOUR) * HOUR;
			from -= pad;
			to += pad;
		}
		return { from, to };
	}

	let dragging = $state<'start' | 'end' | null>(null);
	let frozen = $state<{ from: number; to: number } | null>(null);
	const win = $derived(frozen ?? fit(start, end));
	const span = $derived(win.to - win.from);

	const deg = (ms: number) => A0 + ((ms - win.from) / span) * SWEEP;
	const pt = (ms: number, r = R) => {
		const a = (deg(ms) * Math.PI) / 180;
		return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
	};
	function arc(a: number, b: number, r = R) {
		a = Math.max(a, win.from);
		b = Math.min(b, win.to);
		if (b <= a) return '';
		const p1 = pt(a, r);
		const p2 = pt(b, r);
		return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${deg(b) - deg(a) > 180 ? 1 : 0} 1 ${p2.x} ${p2.y}`;
	}

	let svg: SVGSVGElement | undefined = $state();
	function msAt(e: PointerEvent): number {
		const r = svg!.getBoundingClientRect();
		const a =
			(Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) /
			Math.PI;
		let rel = (((a - A0) % 360) + 360) % 360;
		// In the gap at the bottom: stick to the nearer end.
		if (rel > SWEEP) rel = rel > SWEEP + (360 - SWEEP) / 2 ? 0 : SWEEP;
		return Math.round((win.from + (rel / SWEEP) * span) / STEP) * STEP;
	}

	/**
	 * The end set last, which a new length keeps: a new entry ends now, so its
	 * length moves the start; once the start is set, the length moves the end.
	 */
	let anchor = $state<'start' | 'end'>('end');

	/** Move one end; the other stays. Never shorter than a step, never past now. */
	function set(which: 'start' | 'end', ms: number) {
		anchor = which;
		if (which === 'start') {
			const s = Math.min(ms, end - STEP);
			if (s === start) return;
			start = s;
		} else {
			const e = Math.min(Math.max(ms, start + STEP), Date.now());
			if (e === end) return;
			end = e;
		}
		tick();
	}

	function down(which: 'start' | 'end', e: PointerEvent) {
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
		dragging = which;
		frozen = win;
	}
	function move(e: PointerEvent) {
		if (dragging) set(dragging, msAt(e));
	}
	function up() {
		dragging = null;
		frozen = null;
		rebase();
	}
	function key(which: 'start' | 'end', e: KeyboardEvent) {
		const d = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP }[e.key];
		if (!d) return;
		e.preventDefault();
		set(which, (which === 'start' ? start : end) + d);
		rebase();
	}

	// A typed time, for jumps the zoomed ring can't reach in one drag. A start
	// is the latest such time before the wake-up, an end the first one after
	// falling asleep (00:30 after 23:10 is the next day). Never in the future;
	// if that turns the sleep inside out, the other end keeps the duration.
	// A tap on a time opens the wheels for it: big jumps there, fine-tuning on the ring.
	let picking = $state<'start' | 'end' | 'len' | null>(null);
	/** The month, opened from the calendar chip: the whole sleep moves to that day. */
	let dayOpen = $state(false);
	const otherDay = $derived(startOfDay(start) !== startOfDay(clock.now));

	// What the end wheels count from: the sleep as it was when they opened (or
	// was last set another way), not as the previous cell left it. Scrolling a
	// wheel there and back then returns to where it began.
	let base = { start, end };
	const rebase = () => (base = { start, end });

	function typed(which: 'start' | 'end', h: number, m: number) {
		anchor = which;
		if (which === 'start') {
			let at = atTime(end, h, m);
			if (at >= end) at = addDays(at, -1);
			start = at;
			rebase();
			return;
		}
		const now = Date.now();
		let at = atTime(base.start, h, m);
		if (at <= base.start) {
			// Past midnight (00:30 after 23:10) when that isn't in the future.
			// Otherwise a wake-up earlier than the falling asleep, the same day:
			// the sleep moves there and keeps its length.
			const next = addDays(at, 1);
			if (next <= now) at = next;
		}
		// Never in the future, and never another day: the wheels settle back.
		if (at > now) return;
		end = at;
		start = at <= base.start ? at - (base.end - base.start) : base.start;
	}

	/**
	 * How long it lasted, from the wheels: the end set last stays and the other
	 * moves. Never past now (the wheels settle back), never nothing.
	 */
	function setLength(h: number, m: number) {
		const len = (h * 60 + m) * MIN;
		if (len < MIN) return;
		if (anchor === 'start') end = Math.min(start + len, Math.floor(Date.now() / MIN) * MIN);
		else start = end - len;
		rebase();
	}

	/** Another day for the time being set: the whole sleep moves, its length stays. */
	function setDay(which: 'start' | 'end', d: number) {
		const ms = which === 'start' ? start : end;
		const len = end - start;
		// Today can't pass the present: then it ends now.
		const e = Math.min(end + onDay(d, ms) - ms, Math.floor(Date.now() / MIN) * MIN);
		end = e;
		start = e - len;
		rebase();
	}

	// Exact minutes (dragging snaps to 5): "−1 min" must differ from "Now".
	function nudgeEnd(offsetMin: number) {
		anchor = 'end';
		const len = end - start;
		const e = Math.floor((reference - offsetMin * MIN) / MIN) * MIN;
		end = e;
		start = e - len;
		rebase();
	}

	// Hour labels (every 2 h on long windows), minor ticks every 15 or 30 min.
	const ticks = $derived.by(() => {
		const long = span > 8 * HOUR;
		const minor = long ? 30 * MIN : 15 * MIN;
		const out: { ms: number; label: boolean; hour: number }[] = [];
		for (let ms = win.from; ms <= win.to; ms += minor) {
			const d = new Date(ms);
			const onHour = d.getMinutes() === 0;
			out.push({ ms, hour: d.getHours(), label: onHour && (!long || d.getHours() % 2 === 0) });
		}
		return out;
	});
	const nowMs = $derived(clock.now);
	const handles = $derived([
		{ which: 'start' as const, ms: start },
		{ which: 'end' as const, ms: end }
	]);
</script>

<div class="flex flex-col items-center">
	<div class="relative w-full max-w-[300px]">
		<svg
			bind:this={svg}
			viewBox="0 0 {SIZE} {SIZE}"
			class="w-full touch-none select-none"
			onpointermove={move}
			onpointerup={up}
			onpointercancel={up}
			role="group"
			aria-label={t.ui.timeRing.picker}
		>
			<path
				d={arc(win.from, win.to)}
				fill="none"
				stroke="var(--card-2)"
				stroke-width="30"
				stroke-linecap="round"
			/>
			{#each ticks as tk (tk.ms)}
				{#if tk.label}
					{@const a = pt(tk.ms, R + 27)}
					<text
						x={a.x}
						y={a.y}
						text-anchor="middle"
						dominant-baseline="central"
						font-size="12"
						fill="var(--ink)"
						fill-opacity="0.8"
						class="tnum">{tk.hour}</text
					>
				{:else}
					{@const a = pt(tk.ms, R + 22)}
					{@const b = pt(tk.ms, R + 18)}
					<line
						x1={a.x}
						y1={a.y}
						x2={b.x}
						y2={b.y}
						stroke="var(--line)"
						stroke-width="1.5"
						stroke-linecap="round"
					/>
				{/if}
			{/each}
			{#each others as o (o.start)}
				<path d={arc(o.start, o.end)} fill="none" stroke="var(--sleep-soft)" stroke-width="30" />
			{/each}
			{#if nowMs > win.from && nowMs < win.to}
				<!-- now -->
				{@const a = pt(nowMs, R - 15)}
				{@const b = pt(nowMs, R + 15)}
				<line
					x1={a.x}
					y1={a.y}
					x2={b.x}
					y2={b.y}
					stroke="var(--ink)"
					stroke-width="2"
					stroke-linecap="round"
				/>
			{/if}
			<path
				d={arc(start, end)}
				fill="none"
				stroke="var(--sleep)"
				stroke-width="30"
				stroke-linecap="round"
			/>

			<!-- handles: large invisible hit area for thumbs; the end is drawn on top -->
			{#each handles as h (h.which)}
				{@const p = pt(h.ms)}
				<g
					class="cursor-grab outline-none"
					onpointerdown={(e) => down(h.which, e)}
					onkeydown={(e) => key(h.which, e)}
					role="slider"
					tabindex="0"
					aria-label={h.which === 'start' ? t.sleep.fellAsleep : t.sleep.wokeUp}
					aria-valuetext={time(h.ms)}
					aria-valuenow={h.ms}
				>
					<circle cx={p.x} cy={p.y} r="28" fill="transparent" />
					<circle
						cx={p.x}
						cy={p.y}
						r={dragging === h.which ? 18 : 15}
						fill="var(--card)"
						stroke="var(--sleep)"
						stroke-width="3"
					/>
					<g transform="translate({p.x - 8} {p.y - 8})" class="text-ink">
						<Icon name={h.which === 'start' ? 'moon' : 'sun'} size={16} />
					</g>
				</g>
			{/each}
		</svg>
		<!-- the times are on the chips below; the middle shows how long, and a tap sets it -->
		<button
			class={[
				'absolute top-1/2 left-1/2 flex min-h-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[22px] px-4 py-1.5',
				picking === 'len' ? 'bg-ink text-bg' : 'bg-card shadow-card active:bg-card-2'
			]}
			aria-expanded={picking === 'len'}
			aria-label={t.ui.timeRing.changeLength(duration(end - start))}
			onclick={() => (picking = picking === 'len' ? null : 'len')}
		>
			<span class="flex items-center gap-1 text-[13px] opacity-70">
				{t.common.duration}<Pencil size={12} aria-hidden="true" />
			</span>
			<span class="tnum text-[26px] leading-tight font-semibold whitespace-nowrap">
				{duration(end - start)}
			</span>
		</button>
	</div>

	<!-- the day the baby fell asleep; a tap opens a month to move the sleep to another day -->
	<button
		class="mb-1 flex h-11 items-center self-start"
		aria-label={t.ui.changeDay(dayShort(start, clock.now))}
		aria-expanded={dayOpen}
		onclick={() => (dayOpen = !dayOpen)}
	>
		<span
			class={[
				'flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold',
				dayOpen ? 'bg-ink text-bg' : otherDay ? 'bg-accent text-accent-ink' : 'bg-card shadow-card'
			]}
		>
			<CalendarDays size={14} aria-hidden="true" />
			<span class="first-letter:uppercase">{dayShort(start, clock.now)}</span>
		</span>
	</button>
	{#if dayOpen}
		<div class="mb-2 w-full rounded-[24px] bg-card-2/60 p-3">
			<MonthGrid
				value={start}
				onselect={(d) => {
					dayOpen = false;
					setDay('start', d);
				}}
			/>
		</div>
	{/if}

	<!-- tap a time to set it on the wheels: big jumps, then fine-tune on the ring -->
	<div class="mb-2 flex w-full gap-2">
		{#each handles as h (h.which)}
			<button
				class={[
					'flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-medium',
					picking === h.which ? 'bg-ink text-bg' : 'bg-card shadow-card'
				]}
				aria-expanded={picking === h.which}
				aria-label="{h.which === 'start' ? t.sleep.fellAsleep : t.sleep.wokeUp} {time(h.ms)}"
				onclick={() => {
					rebase();
					picking = picking === h.which ? null : h.which;
				}}
			>
				<Icon name={h.which === 'start' ? 'moon' : 'sun'} size={18} flat={picking === h.which} />
				<span class="tnum">{time(h.ms)}</span>
				{#if dayHint(h.ms)}
					<span class="rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-ink"
						>{dayHint(h.ms)}</span
					>
				{/if}
			</button>
		{/each}
	</div>
	{#if picking === 'len'}
		{@const min = Math.round((end - start) / MIN)}
		<div class="mb-2 w-full">
			<TimeWheels
				hour={Math.min(23, Math.floor(min / 60))}
				minute={min % 60}
				label={t.common.duration}
				units
				onpick={setLength}
			/>
		</div>
	{:else if picking}
		{@const which = picking}
		{@const ms = which === 'start' ? start : end}
		<div class="mb-2 w-full">
			<TimeWheels
				hour={new Date(ms).getHours()}
				minute={new Date(ms).getMinutes()}
				label={which === 'start' ? t.sleep.fellAsleep : t.sleep.wokeUp}
				onpick={(h, m) => typed(which, h, m)}
			/>
		</div>
	{/if}

	{#if nudges}
		<div class="mt-1 flex w-full gap-2">
			{#each [0, 1, 5, 10] as off (off)}
				<button
					class={[
						'h-11 min-w-0 rounded-full bg-card text-sm font-medium whitespace-nowrap shadow-card',
						off === 0 ? 'flex-[1.6]' : 'flex-1'
					]}
					onclick={() => nudgeEnd(off)}
				>
					{off === 0 ? t.ui.timeRing.endNow : `−${off} min`}
				</button>
			{/each}
		</div>
	{/if}
</div>
