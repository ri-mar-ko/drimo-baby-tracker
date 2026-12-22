<script lang="ts">
	// The app's own time editor, in place of the phone's clock picker: two
	// wheels, hours and minutes, that scroll under the thumb. A tap on the number
	// in the middle turns it into a field for typing. It only reports hours and
	// minutes; the host decides which day they belong to. With `units` the same
	// wheels set a length ("1 h 25 min") instead of a time of day.
	import { untrack } from 'svelte';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';

	let {
		hour,
		minute,
		label,
		units = false,
		onpick
	}: {
		hour: number;
		minute: number;
		/** What is being set, read out by screen readers. */
		label: string;
		/** A length, not a time of day: "h" and "min" after the wheels, no colon. */
		units?: boolean;
		onpick: (hour: number, minute: number) => void;
	} = $props();

	const CELL = 44;
	const pad = (n: number) => String(n).padStart(2, '0');
	// A length reads "2 h 05 min": hours as they are, minutes in two digits.
	const show = (k: 'h' | 'm', n: number) => (units && k === 'h' ? String(n) : pad(n));
	const cols = [
		{ key: 'h', count: 24, name: t.ui.timeWheels.hours },
		{ key: 'm', count: 60, name: t.ui.timeWheels.minutes }
	] as const;
	type Key = (typeof cols)[number]['key'];

	const nodes: Partial<Record<Key, HTMLDivElement>> = {};
	// Scrolling we started ourselves must not be read back as the user's.
	const quiet: Record<Key, number> = { h: 0, m: 0 };
	let typing = $state<Key | null>(null);
	const current = (k: Key) => (k === 'h' ? hour : minute);

	function set(k: Key, v: number) {
		if (v === current(k)) return;
		onpick(k === 'h' ? v : hour, k === 'm' ? v : minute);
	}

	// When each wheel last moved under the finger: while it does, the value
	// follows the wheel and the wheel must not be snapped to the value.
	const touched: Record<Key, number> = { h: 0, m: 0 };

	function scrollTo(k: Key, v: number, smooth: boolean, own = false) {
		const node = nodes[k];
		if (!node || Math.abs(node.scrollTop - v * CELL) < 1) return;
		if (!own && performance.now() - touched[k] < 300) return;
		quiet[k] = performance.now() + (smooth ? 400 : 80);
		node.scrollTo({ top: v * CELL, behavior: smooth ? 'smooth' : 'instant' });
	}

	// The value changed from outside (a ± chip, the ring): follow it.
	$effect(() => {
		scrollTo('h', hour, false);
		scrollTo('m', minute, false);
		// A step the host refused (a time in the future): settle back once the wheel rests.
		const id = setTimeout(() => {
			scrollTo('h', hour, true);
			scrollTo('m', minute, true);
		}, 350);
		return () => clearTimeout(id);
	});

	// Once a wheel rests it must show the value in force: a pick the host
	// refused or changed (a time in the future) rolls back to it.
	const rest: Partial<Record<Key, ReturnType<typeof setTimeout>>> = {};
	$effect(() => () => Object.values(rest).forEach(clearTimeout));

	function onscroll(k: Key, count: number) {
		const node = nodes[k];
		if (!node || performance.now() < quiet[k]) return;
		touched[k] = performance.now();
		const v = Math.max(0, Math.min(count - 1, Math.round(node.scrollTop / CELL)));
		if (v !== current(k)) {
			tick();
			set(k, v);
		}
		clearTimeout(rest[k]);
		rest[k] = setTimeout(() => scrollTo(k, current(k), true, true), 260);
	}

	function tap(k: Key, v: number) {
		if (v === current(k)) typing = k;
		else {
			set(k, v);
			scrollTo(k, v, true, true);
		}
	}

	function typed(k: Key, count: number, e: Event) {
		const n = Number((e.currentTarget as HTMLInputElement).value);
		typing = null;
		if (!Number.isInteger(n) || n < 0 || n >= count) return;
		set(k, n);
		scrollTo(k, n, false, true);
	}
</script>

<div
	class="relative mx-auto flex w-full max-w-[280px] items-center justify-center gap-2 rounded-[24px] bg-card px-4 shadow-card"
	role="group"
	aria-label={label}
>
	<!-- the row being read -->
	<div
		class="pointer-events-none absolute inset-x-3 top-1/2 h-11 -translate-y-1/2 rounded-2xl bg-card-2"
	></div>
	{#each cols as c, i (c.key)}
		{#if i === 1 && !units}<span class="relative z-10 text-2xl font-semibold">:</span>{/if}
		<div class="relative h-[132px] w-20">
			<div
				class="no-scrollbar wheel h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
				{@attach (node) => {
					nodes[c.key] = node;
					// Placed once: read untracked, or every change of the value would
					// re-run this and snap the wheel under the finger.
					node.scrollTop = untrack(() => current(c.key)) * CELL;
					return () => delete nodes[c.key];
				}}
				onscroll={() => onscroll(c.key, c.count)}
				role="listbox"
				tabindex="0"
				aria-label="{label}: {c.name}"
				onkeydown={(e) => {
					const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
					if (!d) return;
					e.preventDefault();
					const v = Math.max(0, Math.min(c.count - 1, current(c.key) + d));
					set(c.key, v);
					scrollTo(c.key, v, false, true);
				}}
			>
				<div class="h-11"></div>
				{#each { length: c.count }, v (v)}
					{@const on = v === current(c.key)}
					<button
						class={[
							'tnum flex h-11 w-full snap-center items-center justify-center text-[26px] leading-none font-semibold',
							on ? 'text-ink' : 'text-muted/60'
						]}
						role="option"
						aria-selected={on}
						tabindex="-1"
						onclick={() => tap(c.key, v)}>{show(c.key, v)}</button
					>
				{/each}
				<div class="h-11"></div>
			</div>
			{#if typing === c.key}
				<!-- typing replaces the middle cell; leaving the field commits it -->
				<input
					class="tnum absolute inset-x-0 top-11 z-20 h-11 rounded-2xl bg-card text-center text-[26px] font-semibold ring-2 ring-ink outline-none"
					inputmode="numeric"
					maxlength="2"
					{@attach (node) => {
						node.focus();
						node.select();
					}}
					aria-label="{label}: {c.name}"
					value={show(c.key, current(c.key))}
					onblur={(e) => typed(c.key, c.count, e)}
					onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
				/>
			{/if}
		</div>
		{#if units}
			<span class="relative z-10 w-8 text-sm font-medium text-muted"
				>{c.key === 'h' ? 'h' : 'min'}</span
			>
		{/if}
	{/each}
</div>

<style>
	/* numbers fade toward the top and bottom of the wheel */
	.wheel {
		mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent);
	}
</style>
