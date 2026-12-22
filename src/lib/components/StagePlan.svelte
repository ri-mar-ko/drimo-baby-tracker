<script lang="ts">
	// The plan from birth to 2 years; the current stage is open, the others on tap.
	import { dateFormatter, t } from '#lib/i18n.ts';
	import { ChevronRight } from '@lucide/svelte';
	import { stageLines, stageStart, stages } from '#lib/guidance/stages.ts';
	import { store } from '#lib/store.svelte.ts';
	import StageLineIcon from './StageLineIcon.svelte';
	import BottomSheet from './ui/BottomSheet.svelte';

	let {
		open,
		current,
		waitingForWeight = false,
		onclose
	}: {
		open: boolean;
		/** Index of the stage the baby is in. */
		current: number;
		/** Old enough for the second stage, but the weight isn't there yet. */
		waitingForWeight?: boolean;
		onclose: () => void;
	} = $props();

	// Opens on the current stage; a tap on another one overrides it until reopened.
	let expanded = $derived<number | null>(open ? current : null);

	const date = dateFormatter({
		day: 'numeric',
		month: 'numeric',
		year: 'numeric'
	});
</script>

<BottomSheet {open} title={t.ageGuide.plan.title} {onclose}>
	<div class="space-y-1.5 pb-2">
		<p class="px-1 pb-2 text-sm text-muted">
			{t.ageGuide.plan.intro}
		</p>
		{#each stages as stage, i (stage.from)}
			{@const here = i === current}
			<div class={['rounded-2xl bg-card shadow-card', here && 'ring-2 ring-accent']}>
				<button
					class="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left"
					aria-expanded={expanded === i}
					onclick={() => (expanded = expanded === i ? null : i)}
				>
					<span
						class={[
							'tnum grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold',
							here
								? 'bg-accent text-accent-ink'
								: i < current
									? 'bg-ink text-bg'
									: 'bg-card-2 text-muted'
						]}>{i < current ? '✓' : i + 1}</span
					>
					<span class="min-w-0 flex-1">
						<span class="block text-[15px] font-semibold">
							{here ? t.ageGuide.plan.current(stage.name) : stage.name}
						</span>
						<span class="tnum block text-xs text-muted">
							{i > 1
								? t.ageGuide.plan.rangeFrom(
										stage.range,
										date.format(stageStart(store.baby.birthDate, i))
									)
								: stage.range}
						</span>
					</span>
					<ChevronRight
						size={16}
						class={['text-muted transition-transform', expanded === i && 'rotate-90']}
					/>
				</button>
				{#if expanded === i}
					<div class="space-y-1 px-3 pb-3 text-sm leading-snug">
						{#each stageLines(i, store.baby.sex, store.baby.feedingType) as line (line.text)}
							<p><StageLineIcon topic={line.topic} />{line.text}</p>
						{/each}
						{#if i === 1}
							<p class="pt-1 text-xs text-muted">
								{t.ageGuide.plan.regainedStarts}
								{waitingForWeight ? t.ageGuide.plan.waitingForWeight : ''}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</BottomSheet>
