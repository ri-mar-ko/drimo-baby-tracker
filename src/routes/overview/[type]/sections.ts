// The names of the cards of the Overview page, as the list for arranging them shows them.
import type { SectionId } from '#lib/detailLayout.svelte.ts';
import { t } from '#lib/i18n.ts';
import type { FocusType } from '#lib/periods.ts';

/** The title of the chart of one type, a bar a day. */
const chartTitle = (type: FocusType) =>
	type === 'sleep'
		? t.overview.sleepChart.title
		: type === 'feed'
			? t.overview.feedChart.title
			: type === 'diaper'
				? t.overview.diaperChart.title
				: t.overview.tummyChart.title;

/** A card's own heading, as the list for arranging names it. */
export const sectionLabel = (id: SectionId, type: FocusType, storyTitle: string): string =>
	({
		hero: t.overview.sections.summary,
		now: t.overview.now,
		story: storyTitle,
		night: t.charts.night.title,
		tiles: t.overview.sections.numbers,
		colors: t.overview.stoolColor,
		chart: chartTitle(type),
		usually: t.overview.usually,
		pattern: t.charts.sleepPattern.title,
		stretch: t.overview.stretchChart.title,
		regularity: t.charts.regularity.title,
		nursing: t.overview.nursingChart.title
	})[id];
