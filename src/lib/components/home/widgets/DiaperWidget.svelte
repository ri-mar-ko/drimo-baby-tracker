<script lang="ts">
	// The diaper card of Home: how long since the last diaper (on a past day, how
	// many), the wet minimum for the age, and one button each for wet, dirty and both.
	import { duration } from '#lib/format.ts';
	import { diaperTargets } from '#lib/guidance/tables.ts';
	import { tick } from '#lib/haptics.ts';
	import { t } from '#lib/i18n.ts';
	import { store } from '#lib/store.svelte.ts';
	import Icon from '../../ui/Icon.svelte';
	import Widget from '../Widget.svelte';
	import { rail } from './buttons.ts';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let { card, home }: { card: CardBase; home: HomeDay } = $props();

	const diapers = $derived(
		home.events.filter((e) => e.type === 'diaper' && e.start >= home.day).length
	);
	const wetMin = $derived(diaperTargets(home.age + 1).wet);
	const diaperQuick = [
		{ wet: true, dirty: false, icon: 'wet', label: t.diaper.wet },
		{ wet: false, dirty: true, icon: 'dirty', label: t.diaper.dirty },
		{ wet: true, dirty: true, icon: 'both', label: t.diaper.both }
	] as const;
	/** One tap on Home: a diaper right now, with undo. */
	function logDiaper(q: (typeof diaperQuick)[number]) {
		if (!home.firstTap(q.icon, Date.now())) return;
		tick();
		const at = Date.now();
		const id = store.add(
			{ type: 'diaper', start: at, end: at, data: { wet: q.wet, dirty: q.dirty } },
			{ toast: false }
		);
		store.showToast(t.widgets.diaper.logged(q.label.toLowerCase()), () =>
			store.update(id, { deleted: true })
		);
	}
	const diaperValue = $derived(
		!home.isToday
			? home.blank
				? '—'
				: t.widgets.diaper.count(diapers)
			: store.lastDiaper
				? t.widgets.ago(duration(home.now - store.lastDiaper.start))
				: t.widgets.nothingYet
	);
	const diaperSub = $derived(
		home.blank
			? t.widgets.noEntries
			: home.isToday && !store.lastDiaper
				? store.canLog
					? t.widgets.diaper.oneTap
					: t.widgets.noEntryToday
				: wetMin > 0
					? t.widgets.diaper.wetMin(wetMin)
					: // today the count is beside the buttons
						home.isToday
						? undefined
						: t.widgets.diaper.count(diapers)
	);
	const diaperStat = $derived(
		home.isToday && store.lastDiaper
			? {
					label: t.widgets.diaper.todayCount(diapers),
					counts: { wet: home.sum.wet, dirty: home.sum.dirty }
				}
			: undefined
	);
</script>

{#snippet diaperActions()}
	<div class={rail}>
		{#each diaperQuick as q (q.icon)}
			<button
				class="grid size-12 shrink-0 place-items-center rounded-full bg-diaper-soft active:scale-95"
				aria-label={t.widgets.diaper.logNow(q.label)}
				onclick={() => logDiaper(q)}
			>
				<Icon name={q.icon} size={24} />
			</button>
		{/each}
	</div>
{/snippet}

<Widget
	{...card}
	href={home.href('diaper')}
	value={diaperValue}
	sub={diaperSub}
	stat={diaperStat}
	counts={home.blank || home.isToday ? undefined : { wet: home.sum.wet, dirty: home.sum.dirty }}
	bars={{
		a: home.week.map((d) => d.wet),
		b: home.week.map((d) => d.dirty),
		color: 'var(--c-wet)',
		colorB: 'var(--c-dirty)'
	}}
	actions={home.acting ? diaperActions : undefined}
/>
