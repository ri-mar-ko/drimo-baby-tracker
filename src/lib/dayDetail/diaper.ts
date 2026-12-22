// The day view of Diapers: the "Now" rows and the tiles.
import { DAY, addDays } from '../format';
import type { Tile } from '../focusStats';
import { t } from '../i18n';
import type { Ms, Sex } from '../types';
import {
	type Base,
	type Fact,
	ago,
	arrow,
	dayBefore,
	dayEnd,
	fmt1,
	isToday,
	longSpan,
	sameClock,
	when
} from './shared';

const diapersOf = (i: Base) =>
	i.events
		.filter((e) => e.type === 'diaper' && !e.deleted && e.start <= i.now)
		.map((e) => ({
			at: e.start,
			wet: e.type === 'diaper' && e.data.wet,
			dirty: e.type === 'diaper' && e.data.dirty
		}))
		.sort((a, b) => a.at - b.at);

/** Diapers, "Now": the last wet and the last dirty one, with the day when it was not today. */
export function diaperRows(i: Base): Fact[] {
	if (!isToday(i)) return [];
	const all = diapersOf(i);
	const row = (label: string, at: Ms | undefined): Fact[] =>
		at === undefined ? [] : [{ label, value: when(at, i.now), rest: ago(at, i.now) }];
	return [
		...row(t.dayDetail.diaper.lastWet, all.findLast((d) => d.wet)?.at),
		...row(t.dayDetail.diaper.lastDirty, all.findLast((d) => d.dirty)?.at)
	];
}

/**
 * Diapers, the tiles. Wet and dirty since midnight, each against yesterday by
 * this hour (the question the page is opened for), then the wet ones of the last
 * 24 hours against the minimum for the age, and the baby's own longest pause between
 * two poos. More wet diapers is reassuring; for the dirty ones neither direction
 * is better once there is no minimum (`dirtyMatters` false, after about six weeks).
 */
export function diaperTiles(
	i: Base & { sex: Sex | undefined; minWet: number; dirtyMatters: boolean }
): Tile[] {
	const words = t.dayDetail.diaper;
	const today = isToday(i);
	const end = dayEnd(i);
	const all = diapersOf(i);
	const count = (from: Ms, to: Ms, kind: 'wet' | 'dirty') =>
		all.filter((d) => d.at >= from && d.at < to && d[kind]).length;
	const ref = dayBefore(i);
	// Compared whenever the day before has a diaper at all: none by this hour is a real zero.
	const loggedBefore = all.some((d) => d.at >= ref.from && d.at < i.day);
	const [wet, dirty] = [count(i.day, end, 'wet'), count(i.day, end, 'dirty')];
	// The baby's usual by this hour, over the days of the last week that have a diaper logged.
	const week = Array.from({ length: 7 }, (_, k) => addDays(i.day, -(k + 1))).filter((d) =>
		all.some((x) => x.at >= d && x.at < addDays(d, 1))
	);
	const usualWet =
		week.length >= 3
			? week.reduce((a, d) => a + count(d, sameClock(d, i.now), 'wet'), 0) / week.length
			: null;
	const dirtyWeek = count(addDays(i.day, -6), end, 'dirty');
	const tiles: Tile[] = [
		{
			label: t.diaper.wet,
			value: String(wet),
			sub: today
				? usualWet === null
					? undefined
					: words.usuallyByNow(fmt1(usualWet))
				: i.minWet
					? words.minADay(i.minWet)
					: undefined,
			delta: loggedBefore ? ref.versus(arrow(wet, count(ref.from, ref.to, 'wet'), fmt1)) : undefined
		},
		{
			label: t.diaper.dirty,
			value: String(dirty),
			sub: words.lastWeek(dirtyWeek),
			plain: !i.dirtyMatters,
			delta: loggedBefore
				? ref.versus(arrow(dirty, count(ref.from, ref.to, 'dirty'), fmt1))
				: undefined
		}
	];
	// A count at noon cannot be held against a daily minimum; a rolling 24 hours can.
	if (today && all.some((d) => d.at > i.now - DAY))
		tiles.push({
			label: words.wet24h,
			value: String(count(i.now - DAY, i.now + 1, 'wet')),
			sub: i.minWet ? words.min(i.minWet) : undefined
		});
	const poos = all.filter((d) => d.dirty && d.at >= end - 14 * DAY && d.at < end).map((d) => d.at);
	if (poos.length >= 3) {
		let longest = 0;
		for (let k = 1; k < poos.length; k++) longest = Math.max(longest, poos[k] - poos[k - 1]);
		// The pause still going on counts too.
		longest = Math.max(longest, end - poos.at(-1)!);
		tiles.push({
			label: words.longestWithout,
			value: longSpan(longest),
			sub: words.longestPause(i.sex)
		});
	}
	return tiles;
}
