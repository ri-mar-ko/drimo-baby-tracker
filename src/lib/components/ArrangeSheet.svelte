<script lang="ts">
	// Arranging the cards of a page: one row per card, dragged by its handle
	// (or moved with the arrow keys), with − to hide it and + to bring it back.
	// The page behind follows as the rows move.
	import { flip } from 'svelte/animate';
	import { GripVertical, Minus, Plus } from '@lucide/svelte';
	import { t } from '#lib/i18n.ts';
	import { Sorter } from '#lib/sorter.svelte.ts';
	import BottomSheet from './ui/BottomSheet.svelte';

	let {
		open,
		title,
		note,
		items,
		changed,
		onmove,
		ontoggle,
		onreset,
		onclose
	}: {
		open: boolean;
		title: string;
		note: string;
		items: { id: string; label: string; hidden: boolean }[];
		/** Something was moved or hidden: the way back to the default is offered. */
		changed: boolean;
		onmove: (ids: string[]) => void;
		ontoggle: (id: string) => void;
		onreset: () => void;
		onclose: () => void;
	} = $props();

	const ids = () => items.map((x) => x.id);
	const sorter = new Sorter(ids, (next) => onmove(next));

	function step(e: KeyboardEvent, id: string) {
		const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
		const order = ids();
		const at = order.indexOf(id);
		if (!by || at + by < 0 || at + by >= order.length) return;
		e.preventDefault();
		order.splice(at + by, 0, ...order.splice(at, 1));
		onmove(order);
	}
</script>

<BottomSheet {open} {title} {onclose}>
	<p class="px-1 pb-3 text-[13px] leading-snug text-muted">{note}</p>
	<ul class="space-y-2">
		{#each items as it (it.id)}
			<li
				class={[
					'flex h-13 items-center gap-1 rounded-[20px] bg-card pl-1.5 shadow-card',
					sorter.dragging === it.id && 'relative z-10 scale-[1.02] ring-2 ring-ink/15'
				]}
				data-sort-group="arrange"
				data-sort-id={it.id}
				animate:flip={{ duration: 200 }}
			>
				<button
					class="grid size-11 shrink-0 place-items-center"
					aria-label={it.hidden
						? t.widgets.arrange.show(it.label)
						: t.widgets.arrange.hide(it.label)}
					onclick={() => ontoggle(it.id)}
				>
					<span
						class={[
							'grid size-7 place-items-center rounded-full',
							it.hidden ? 'bg-accent text-accent-ink' : 'bg-card-2 text-ink'
						]}
					>
						{#if it.hidden}<Plus size={15} strokeWidth={2.6} />{:else}<Minus
								size={15}
								strokeWidth={2.6}
							/>{/if}
					</span>
				</button>
				<span
					class={[
						'min-w-0 flex-1 truncate text-[16px] font-semibold',
						it.hidden && 'text-muted line-through decoration-1'
					]}>{it.label}</span
				>
				<button
					class="grid h-13 w-12 shrink-0 touch-none place-items-center rounded-full text-muted"
					aria-label={t.widgets.arrange.move(it.label)}
					data-no-swipe
					onpointerdown={(e) => sorter.start(e, it.id, 'arrange')}
					onkeydown={(e) => step(e, it.id)}
				>
					<GripVertical size={20} />
				</button>
			</li>
		{/each}
	</ul>
	<button
		class={[
			'mx-auto mt-1 flex h-11 items-center px-4 text-[14px] font-medium text-muted underline',
			!changed && 'invisible'
		]}
		onclick={onreset}>{t.widgets.arrange.reset}</button
	>
	<button class="btn-primary" onclick={onclose}>{t.widgets.arrange.done}</button>
</BottomSheet>
