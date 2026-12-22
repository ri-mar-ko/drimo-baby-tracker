<script lang="ts">
	// Gentle nudges for today (see guidance/alerts.ts). Each can be dismissed
	// for the day; urgent ones stand out, the rest stay calm.
	import { CircleAlert, Info, TriangleAlert, X } from '@lucide/svelte';
	import { clock } from '#lib/clock.svelte.ts';
	import { MIN, ageDays } from '#lib/format.ts';
	import { alerts, type AlertLevel } from '#lib/guidance/alerts.ts';
	import { suggest } from '#lib/guidance/suggest.ts';
	import { t } from '#lib/i18n.ts';
	import { push } from '#lib/push.svelte.ts';
	import { store } from '#lib/store.svelte.ts';

	const KEY = 'drimo-dismissed';
	let dismissed = $state<string[]>(JSON.parse(localStorage.getItem(KEY) ?? '[]'));

	const now = $derived(Math.floor(clock.now / MIN) * MIN);
	const limit = $derived(
		suggest({
			ageDays: ageDays(store.baby.birthDate, now),
			now,
			lastFeedStart: store.feedAnchor,
			sleepStart: null,
			lastWake: null,
			...store.limit
		})
	);
	const pushProblem = $derived(push.problem(now));
	const list = $derived(
		[
			...(pushProblem ? [{ ...pushProblem, level: 'warn' as const }] : []),
			...alerts({
				events: store.live.toReversed(),
				now,
				birthDate: store.baby.birthDate,
				weightRegained: store.baby.weightRegained,
				birthWeightG: store.baby.birthWeightG,
				// Without a limit now, no feed can be late.
				lastFeedStart: limit.latest === null ? null : store.feedAnchor,
				feedGapMin: limit.gapMin,
				sleeping: !!store.activeSleep,
				sex: store.baby.sex,
				feedingType: store.baby.feedingType,
				nightStartHour: store.baby.nightStartHour,
				nightEndHour: store.baby.nightEndHour
			})
		].filter((a) => !dismissed.includes(a.id))
	);

	function dismiss(id: string) {
		// Keep the list short: ids are per day, old ones can go.
		dismissed = [...dismissed.slice(-30), id];
		localStorage.setItem(KEY, JSON.stringify(dismissed));
	}

	const style: Record<AlertLevel, { box: string; icon: typeof Info }> = {
		urgent: { box: 'bg-[#c2453b] text-white', icon: CircleAlert },
		warn: { box: 'bg-feed-soft', icon: TriangleAlert },
		info: { box: 'bg-card-2', icon: Info }
	};
</script>

{#if list.length}
	<div class="space-y-2">
		{#each list as a (a.id)}
			{@const s = style[a.level]}
			<div
				class={['flex gap-3 rounded-[22px] p-3.5', s.box]}
				role={a.level === 'urgent' ? 'alert' : 'status'}
			>
				<s.icon size={20} class="mt-0.5 shrink-0" />
				<div class="min-w-0 flex-1">
					<div class="text-[15px] font-semibold">{a.title}</div>
					<div
						class={[
							'text-[13px] leading-snug',
							a.level === 'urgent' ? 'text-white/90' : 'text-muted'
						]}
					>
						{a.text}
					</div>
				</div>
				<button
					class="-m-2 grid size-11 shrink-0 place-items-center rounded-full opacity-70"
					onclick={() => dismiss(a.id)}
					aria-label={t.home.alerts.dismiss}
				>
					<X size={16} />
				</button>
			</div>
		{/each}
	</div>
{/if}
