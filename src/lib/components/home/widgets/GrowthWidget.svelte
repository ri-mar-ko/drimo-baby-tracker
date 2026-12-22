<script lang="ts">
	// The growth card of Home: the latest weight with its gain and percentile, the
	// latest length and head beside the button, and the button to measure.
	import { resolve } from '$app/paths';
	import { DAY, shortDate } from '#lib/format.ts';
	import { amount, pctOf, pointsOf } from '#lib/growthDetail.ts';
	import { percentileText } from '#lib/guidance/who.ts';
	import { numberFormatter, t } from '#lib/i18n.ts';
	import { gainText, weeklyGain } from '#lib/report.ts';
	import { store } from '#lib/store.svelte.ts';
	import type { EventOf } from '#lib/types.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { Plus } from '@lucide/svelte';
	import Widget from '../Widget.svelte';
	import { btn, rail } from './buttons.ts';
	import type { CardBase, HomeDay } from './day.svelte.ts';

	let { card, home }: { card: CardBase; home: HomeDay } = $props();

	const growths = $derived(store.live.filter((e): e is EventOf<'growth'> => e.type === 'growth'));
	const weights = $derived(pointsOf(growths, 'weight'));
	const lastW = $derived(weights.at(-1));
	// The same pair of weighings as the growth page and the report (at least three days apart).
	const gain = $derived(weeklyGain(weights));
	// The grey line: the direction, as on the growth page (gain and percentile).
	const growthSub = $derived.by(() => {
		if (!lastW)
			return store.baby.birthWeightG ? t.widgets.growth.birthWeight : t.widgets.growth.addFirst;
		const [y, m, d] = store.baby.birthDate.split('-').map(Number);
		const p = pctOf(
			{ sex: store.baby.sex, birth: new Date(y, m - 1, d).getTime() },
			'weight',
			lastW
		);
		return (
			[gain ? gainText(gain) : null, p === null ? null : percentileText(p)]
				.filter(Boolean)
				.join(' · ') || t.widgets.growth.weighed(ago(lastW.t))
		);
	});
	// Beside the button: the latest length and head, or when the baby was last weighed.
	const growthStat = $derived.by(() => {
		if (!lastW) return undefined;
		const len = pointsOf(growths, 'length').at(-1);
		const head = pointsOf(growths, 'head').at(-1);
		if (len && head)
			return {
				label: t.widgets.growth.lengthHead,
				lead: amount('length', len.g).replace(' cm', ''),
				value: amount('head', head.g)
			};
		if (len) return { label: t.widgets.growth.length, value: amount('length', len.g) };
		if (head) return { label: t.widgets.growth.head, value: amount('head', head.g) };
		return { label: t.widgets.growth.lastWeighed, value: ago(lastW.t) };
	});
	const grams = numberFormatter();
	const ago = (ms: number) => {
		const d = Math.floor((home.now - ms) / DAY);
		return d === 0 ? t.format.today : d === 1 ? t.format.yesterday : t.widgets.growth.daysAgo(d);
	};
</script>

{#snippet growthActions()}
	<div class={rail}>
		<button
			class={[btn, 'min-w-0 flex-1 gap-1.5 bg-tummy-soft active:scale-95']}
			onclick={() => ui.open('growth')}
		>
			<Plus size={17} strokeWidth={2.6} />{t.widgets.growth.measure}
		</button>
	</div>
{/snippet}

<Widget
	{...card}
	def={lastW ? { ...card.def, title: t.widgets.growth.titleOn(shortDate(lastW.t)) } : card.def}
	href={resolve('/overview/growth')}
	value={lastW
		? `${grams.format(lastW.g)} g`
		: store.baby.birthWeightG
			? `${grams.format(store.baby.birthWeightG)} g`
			: t.widgets.nothingYet}
	sub={growthSub}
	stat={growthStat}
	bars={weights.length > 1
		? {
				a: weights.slice(-7).map((w) => w.g - Math.min(...weights.slice(-7).map((x) => x.g)) * 0.9),
				color: 'var(--tummy)'
			}
		: undefined}
	actions={home.acting ? growthActions : undefined}
/>
