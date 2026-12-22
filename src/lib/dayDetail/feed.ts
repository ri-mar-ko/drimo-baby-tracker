// The day view of Feeding: the "Now" rows, the story card of the night against
// the day, and the tiles, with the counting the week and month view reuse.
import { DAY, MIN, addDays, atTime, duration, startOfDay, time, clockHour } from '../format';
import type { Tile } from '../focusStats';
import { feedSessions } from '../guidance/feedSessions';
import { suggest, type SuggestInput } from '../guidance/suggest';
import { overlap, segmentMin } from '../stats';
import { t } from '../i18n';
import { isPump, type Ms } from '../types';
import {
	type Base,
	type Fact,
	type Story,
	ago,
	arrow,
	dayBefore,
	dayEnd,
	fmt1,
	inDay,
	isToday,
	sameClock,
	spansEmptyDay,
	when
} from './shared';

type Limit = Pick<
	SuggestInput,
	| 'maxFeedGapMin'
	| 'weightRegained'
	| 'birthWeightG'
	| 'wakingReleased'
	| 'feedLimit'
	| 'maxFeedGapNightMin'
>;

const feedsOf = (i: Base) =>
	i.events.filter(
		(e) =>
			e.type === 'feed' &&
			!e.deleted &&
			!isPump(e) &&
			e.start <= i.now &&
			// two weeks back is as far as any number here looks
			e.start >= addDays(i.day, -15)
	);
/** Starts of the feeding sessions: a top-up belongs to its session, also over midnight. */
const sessionStarts = (i: Base) => feedSessions(feedsOf(i)).map((s) => s.start);
/** Gaps from one session start to the next, without the ones over an unlogged day. */
export const gapsOf = (starts: Ms[]) =>
	starts
		.slice(1)
		.map((b, k) => ({ a: starts[k], b, len: b - starts[k] }))
		.filter((g) => !spansEmptyDay(g.a, g.b));

export interface FeedNow {
	/** Start of the latest feeding session. */
	last: Ms | null;
	/** A breastfeed is running: when it began. */
	runningSince: Ms | null;
	nextSide: 'L' | 'R' | null;
	/** suggest().latest: the feed deadline, null without a limit. */
	latest: Ms | null;
}

/** Feeding, "Now": the last feed, the side that is next, the deadline. */
export function feedRows(i: Base, f: FeedNow): Fact[] {
	if (!isToday(i)) return [];
	const words = t.dayDetail.feed;
	const rows: Fact[] = [];
	if (f.runningSince !== null)
		rows.push({
			label: words.nursingSince,
			value: when(f.runningSince, i.now),
			rest: duration(i.now - f.runningSince)
		});
	else if (f.last !== null) {
		rows.push({ label: words.lastFeed, value: when(f.last, i.now), rest: ago(f.last, i.now) });
		// How long it took: a full feed or a snack, for the parent who was not there.
		const session = feedSessions(feedsOf(i)).at(-1);
		let left = 0;
		let right = 0;
		let ml = 0;
		for (const e of session?.feeds ?? []) {
			if (e.type !== 'feed') continue;
			if (e.data.kind === 'breast') {
				left += segmentMin(e.data.segments, 'L', i.now);
				right += segmentMin(e.data.segments, 'R', i.now);
			} else if (e.data.kind === 'bottle') ml += e.data.ml;
		}
		if (left + right > 0)
			rows.push({
				label: words.took,
				value: duration((left + right) * MIN),
				rest: left && right ? words.sides(left, right) : left ? words.left : words.right
			});
		else if (ml) rows.push({ label: t.feed.bottle, value: `${ml} ml` });
	}
	if (f.nextSide && f.runningSince === null)
		rows.push({
			label: words.next,
			value: f.nextSide === 'L' ? words.leftBreast : words.rightBreast
		});
	if (f.latest !== null && f.runningSince === null)
		rows.push(
			i.now > f.latest
				? { label: words.timeToFeed, value: time(f.latest), rest: words.limitWas }
				: {
						label: words.feedBy,
						value: time(f.latest),
						rest: words.in(duration(f.latest - i.now))
					}
		);
	return rows;
}

/**
 * Feeding, the story card: the night that ended this morning against the day.
 * The night is the whole night (from the night hour the evening before), so
 * the gap over midnight is in it; the day is from the morning to the night hour.
 */
export function feedStory(
	i: Base & { limit: Limit; feedBand: [number, number] | null }
): Story | null {
	const starts = sessionStarts(i);
	if (starts.length === 0) return null;
	const words = t.dayDetail.feed.story;
	const today = isToday(i);
	const gaps = gapsOf(starts);
	const nightOf = (d: Ms): [Ms, Ms] => [
		atTime(addDays(d, -1), i.nightStartHour, 0),
		atTime(d, i.nightEndHour, 0)
	];
	const count = (from: Ms, to: Ms) => starts.filter((s) => s >= from && s < to).length;
	const [nFrom, nTo] = nightOf(i.day);
	// A gap belongs to the night when at least half of it lies in the night hours.
	const nightGap = gaps
		.filter((g) => overlap(g.a, g.b, nFrom, nTo) >= g.len / 2)
		.reduce((m, g) => Math.max(m, g.len), 0);
	const band: Fact[] = [
		{ label: words.longestNightGap, value: nightGap ? duration(nightGap) : '—' },
		{ label: words.atNight, value: `${count(nFrom, nTo)}×` },
		{ label: words.byDay, value: `${count(nTo, atTime(i.day, i.nightStartHour, 0))}×` }
	];

	const lines: string[] = [];
	// Gaps that ended in this day against the limit that held for each: the
	// parents' own (day or night value by when the earlier feed began), or the
	// newborn one.
	const judged = gaps
		.filter((g) => inDay(i, g.b))
		.map((g) => {
			const s = suggest({
				...i.limit,
				nightStartHour: i.nightStartHour,
				nightEndHour: i.nightEndHour,
				ageDays: i.ageDays - Math.round((i.day - startOfDay(g.a)) / DAY),
				now: g.a,
				lastFeedStart: g.a,
				sleepStart: null,
				lastWake: null
			});
			return { ...g, latest: s.latest, gapMin: s.gapMin, own: s.limit === 'own' };
		})
		.filter((g) => g.latest !== null);
	if (judged.length) {
		// Five minutes of grace: a feed logged a little late is not a missed limit.
		const over = judged.filter((g) => g.b - g.latest! > 5 * MIN);
		const own = judged.every((g) => g.own);
		// Say the value only when one limit held all day (not a day and a night one).
		const value =
			new Set(judged.map((g) => g.gapMin)).size === 1 ? duration(judged[0].gapMin * MIN) : '';
		if (over.length === 0) lines.push(words.allWithin({ today, own, value }));
		else {
			const max = over.reduce((m, g) => (g.len > m.len ? g : m));
			lines.push(
				words.over({
					n: over.length,
					today,
					own,
					value,
					span: duration(max.len),
					from: time(max.a),
					to: time(max.b)
				})
			);
		}
	}
	// The nights before this one; a night counts when the day around it was logged.
	const nights = Array.from({ length: 7 }, (_, k) => addDays(i.day, -(k + 1)))
		.filter((d) => count(addDays(d, -1), addDays(d, 1)) > 0)
		.map((d) => count(...nightOf(d)));
	if (nights.length >= 3)
		lines.push(
			words.nightsAverage(nights.length, fmt1(nights.reduce((a, b) => a + b, 0) / nights.length))
		);

	const note = today
		? words.last24h(count(i.now - DAY, i.now + 1), i.feedBand)
		: i.feedBand
			? words.band(i.feedBand[0], i.feedBand[1])
			: undefined;
	return {
		title: words.title,
		hint: words.hint(clockHour(i.nightStartHour), clockHour(i.nightEndHour)),
		band,
		lines,
		note
	};
}

/**
 * Breast minutes and bottles of the feeds that began in [from, to), each
 * breastfeed cut at `to`, so a day so far can be held against yesterday so far.
 */
export function feedAmounts(i: Pick<Base, 'events' | 'now'>, from: Ms, to: Ms) {
	const feeds = i.events.filter(
		(e) => e.type === 'feed' && !e.deleted && !isPump(e) && e.start >= from && e.start < to
	);
	let left = 0;
	let right = 0;
	let bottleMl = 0;
	let bottles = 0;
	for (const e of feeds) {
		if (e.type !== 'feed') continue;
		if (e.data.kind === 'breast') {
			const cut = e.data.segments
				.filter((x) => x.start < to)
				.map((x) => (x.end === null || x.end > to ? { ...x, end: Math.min(to, i.now) } : x));
			left += segmentMin(cut, 'L', i.now) * MIN;
			right += segmentMin(cut, 'R', i.now) * MIN;
		} else if (e.data.kind === 'bottle') {
			bottleMl += e.data.ml;
			bottles++;
		}
	}
	return {
		left,
		right,
		breast: left + right,
		bottleMl,
		bottles,
		/** Breastfeeding sessions: a top-up belongs to the feed before it. */
		sessions: feedSessions(feeds.filter((e) => e.type === 'feed' && e.data.kind === 'breast'))
			.length
	};
}

/** Which breast got more, for the foot of the Left / right tile. */
export function sideFoot(left: Ms, right: Ms): NonNullable<Tile['foot']> {
	const words = t.dayDetail.feed;
	const d = Math.abs(left - right);
	if (d < MIN) return { icon: 'even', amount: words.even, against: words.bothSides };
	return left > right
		? { icon: 'left', amount: words.leftMore(duration(d)), against: words.moreThanRight }
		: { icon: 'right', amount: words.rightMore(duration(d)), against: words.moreThanLeft };
}

/** Feeding, the tiles: how much against the day before, the gaps (the one over midnight included), the sides, pump. */
export function feedTiles(i: Base): Tile[] {
	const words = t.dayDetail.feed;
	const versus = t.dayDetail.versus;
	const today = isToday(i);
	const gaps = gapsOf(sessionStarts(i));
	const of = (from: Ms, to: Ms) => gaps.filter((g) => g.b >= from && g.b < to);
	const mean = (gs: { len: Ms }[]) =>
		gs.length ? gs.reduce((a, g) => a + g.len, 0) / gs.length : null;
	const mine = of(i.day, dayEnd(i));
	const avg = mean(mine);
	const before = mean(of(addDays(i.day, -1), i.day));
	const longest = mine.reduce<(typeof mine)[number] | null>(
		(m, g) => (!m || g.len > m.len ? g : m),
		null
	);
	const tiles: Tile[] = [
		{
			label: words.avgGap,
			// a longer or shorter gap is not better or worse
			plain: true,
			value: avg === null ? '—' : duration(avg),
			sub: longest ? words.longestFrom(duration(longest.len), time(longest.a)) : words.startToStart,
			delta:
				avg !== null && before !== null
					? (today ? versus.yesterday : versus.previous)(arrow(avg, before, duration))
					: undefined
		}
	];

	// How much, against the day before: the number the parents look for first
	// ("did the baby eat more or less than yesterday by now").
	const cur = feedAmounts(i, i.day, dayEnd(i));
	const ref = dayBefore(i);
	const soFar = feedAmounts(i, ref.from, ref.to);
	const wholeBefore = feedAmounts(i, ref.from, i.day);
	const ml = (v: number) => `${Math.round(v)} ml`;
	const amounts: Tile[] = [];
	if (cur.breast || !cur.bottles) {
		// The baby's own usual by this hour: one odd yesterday should not be the only yardstick.
		const week = Array.from({ length: 7 }, (_, k) => addDays(i.day, -(k + 1)))
			.filter((d) => feedAmounts(i, d, addDays(d, 1)).sessions > 0)
			.map((d) => feedAmounts(i, d, today ? sameClock(d, i.now) : addDays(d, 1)).breast);
		amounts.push({
			label: words.nursingTotal,
			value: duration(cur.breast),
			sub:
				week.length >= 3
					? (today ? words.usuallyByNow : words.usuallyADay)(
							duration(week.reduce((a, b) => a + b, 0) / week.length)
						)
					: undefined,
			delta: wholeBefore.sessions
				? ref.versus(arrow(cur.breast, soFar.breast, duration))
				: undefined
		});
		// Per feeding session, as the hero counts them: a top-up is not a feed of its own.
		amounts.push({
			label: words.avgFeed,
			value: cur.sessions ? duration(cur.breast / cur.sessions) : '—',
			sub: words.oneNursing,
			// an average is held against the whole day before
			delta:
				cur.sessions && wholeBefore.sessions
					? (today ? versus.yesterday : versus.dayBefore)(
							arrow(cur.breast / cur.sessions, wholeBefore.breast / wholeBefore.sessions, duration)
						)
					: undefined
		});
	}
	if (cur.bottles)
		amounts.push({
			label: words.bottleTotal,
			value: ml(cur.bottleMl),
			sub: words.bottles(cur.bottles, ml(cur.bottleMl / cur.bottles)),
			delta: wholeBefore.bottles ? ref.versus(arrow(cur.bottleMl, soFar.bottleMl, ml)) : undefined
		});
	tiles.unshift(...amounts);
	if (cur.breast) {
		const leftPct = Math.round((cur.left / cur.breast) * 100);
		tiles.push({
			label: words.leftRight,
			// The right side is the rest, so the two always make 100.
			value: `${leftPct} / ${100 - leftPct} %`,
			sub: words.sideTimes(duration(cur.left), duration(cur.right)),
			foot: sideFoot(cur.left, cur.right)
		});
	}
	const pumpMl = i.events
		.filter((e) => e.type === 'feed' && !e.deleted && isPump(e) && inDay(i, e.start))
		.reduce((a, e) => a + (e.type === 'feed' && e.data.kind === 'pump' ? e.data.ml : 0), 0);
	if (pumpMl) tiles.push({ label: t.feed.pump, value: `${pumpMl} ml`, sub: words.notAFeed });
	return tiles;
}
