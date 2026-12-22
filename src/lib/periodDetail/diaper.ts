// The week and month view of Diapers: the card of the days with enough wet ones
// and the flagged stools, and the per-day tiles.
import { type Fact, type Story, ago, arrow, fmt1, longSpan, when } from '../dayDetail/shared';
import type { Tile } from '../focusStats';
import { DAY, MIN, addDays, dayShort, startOfDay, time } from '../format';
import { diaperTargets } from '../guidance/tables';
import { t } from '../i18n';
import { FLAGGED_STOOL } from '../report';
import {
	type Base,
	type PeriodDetail,
	MIN_NIGHTS,
	dm,
	mean,
	over,
	periodEnd,
	versus
} from './shared';

export function diaperPeriod(i: Base): PeriodDetail {
	const words = t.periodDetail.diaper;
	const from = i.days[0];
	const to = periodEnd(i);
	const all = i.events
		.filter((e) => e.type === 'diaper' && !e.deleted && e.start <= i.now)
		.map((e) => ({
			at: e.start,
			wet: e.type === 'diaper' && e.data.wet,
			dirty: e.type === 'diaper' && e.data.dirty,
			color: e.type === 'diaper' ? e.data.color : undefined
		}))
		.sort((a, b) => a.at - b.at);
	const mine = all.filter((d) => d.at >= from && d.at < to);
	const lastDay = startOfDay(to - 1);
	// Days that are over and have a diaper logged: an unlogged day is not a dry one.
	const days = i.days
		.filter((d) => over(i, d))
		.map((d) => {
			const on = mine.filter((x) => x.at >= d && x.at < addDays(d, 1));
			return {
				d,
				n: on.length,
				wet: on.filter((x) => x.wet).length,
				dirty: on.filter((x) => x.dirty).length,
				min: diaperTargets(i.ageDays - Math.round((lastDay - d) / DAY) + 1).wet
			};
		})
		.filter((x) => x.n > 0);

	const tiles: Tile[] = [];
	let story: Story | null = null;
	if (days.length >= MIN_NIGHTS) {
		const judged = days.filter((x) => x.min > 0);
		const under = judged.filter((x) => x.wet < x.min);
		const oneMin = new Set(judged.map((x) => x.min)).size === 1 ? judged[0].min : null;
		// Pauses between poos that end in the period, and the one still going on.
		const dirty = all.filter((x) => x.dirty && x.at >= from - 14 * DAY).map((x) => x.at);
		let pause = 0;
		for (let k = 1; k < dirty.length; k++)
			if (dirty[k] >= from && dirty[k] < to) pause = Math.max(pause, dirty[k] - dirty[k - 1]);
		if (to > i.now - MIN && dirty.length) pause = Math.max(pause, i.now - dirty.at(-1)!);
		const band: Fact[] = [
			{ label: words.longestWithout, value: pause ? longSpan(pause) : '—' },
			...(judged.length
				? [
						{
							label: oneMin ? words.daysWithMin(oneMin) : words.daysWithEnough,
							value: t.periodDetail.xOfY(judged.length - under.length, judged.length)
						}
					]
				: []),
			{
				label: words.daysWithPoop,
				value: t.periodDetail.xOfY(days.filter((x) => x.dirty > 0).length, days.length)
			}
		];
		const lines: string[] = [];
		if (under.length) {
			const shown = under.slice(-3).map((x) => `${dm(x.d)} (${x.wet})`);
			const more = under.length - shown.length;
			lines.push(words.under({ min: oneMin, days: shown.join(', '), more }));
		}
		// Pale or red stools, with the time: the ones a doctor asks about.
		const flagged = mine.filter((x) => x.dirty && x.color && FLAGGED_STOOL.includes(x.color));
		if (flagged.length)
			lines.push(
				words.flaggedLine(
					flagged.slice(-3).map((x) =>
						words.flagged({
							color: t.diaper.colors[x.color!],
							key: x.color!,
							day: dayShort(x.at, i.now),
							time: time(x.at)
						})
					)
				)
			);
		story = { title: words.title, hint: words.hint(days.length), band, lines };
	}

	// Wet and dirty a day against the period before, over the logged days of each;
	// compared whenever both have one, as the chips under the hero are.
	const before = i.prevDays
		.map((d) => {
			const on = all.filter((x) => x.at >= d && x.at < addDays(d, 1));
			return {
				n: on.length,
				wet: on.filter((x) => x.wet).length,
				dirty: on.filter((x) => x.dirty).length
			};
		})
		.filter((x) => x.n > 0);
	const comparable = days.length > 0 && before.length > 0;
	if (days.length) {
		const per = (list: { wet: number; dirty: number }[], k: 'wet' | 'dirty') =>
			mean(list.map((x) => x[k]));
		tiles.push({
			label: words.wetADay,
			value: t.report.average(fmt1(per(days, 'wet'))),
			sub: words.inPeriod(mine.filter((x) => x.wet).length),
			delta: comparable ? versus(i, arrow(per(days, 'wet'), per(before, 'wet'), fmt1)) : undefined
		});
		tiles.push({
			label: words.dirtyADay,
			value: t.report.average(fmt1(per(days, 'dirty'))),
			sub: words.inPeriod(mine.filter((x) => x.dirty).length),
			// with no minimum for the age, more or fewer is not better or worse
			plain: diaperTargets(i.ageDays + 1).dirty === 0,
			delta: comparable
				? versus(i, arrow(per(days, 'dirty'), per(before, 'dirty'), fmt1))
				: undefined
		});
	}
	if (days.length)
		tiles.push({
			label: words.diapersADay,
			value: t.report.average(fmt1(mean(days.map((x) => x.n)))),
			sub: words.inPeriod(mine.length)
		});
	// Only while the period runs: from a past week "… ago" would read as the latest.
	const lastDirty = all.findLast((x) => x.dirty)?.at;
	if (to > i.now - MIN && lastDirty !== undefined)
		tiles.push({
			label: t.dayDetail.diaper.lastDirty,
			value: ago(lastDirty, i.now),
			sub: when(lastDirty, i.now)
		});
	return { rows: [], story, tiles };
}
