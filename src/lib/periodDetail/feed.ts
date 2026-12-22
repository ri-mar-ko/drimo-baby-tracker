// The week and month view of Feeding: the night card, the amount and gap tiles
// and when the long night pause usually falls.
import { feedAmounts, gapsOf, sideFoot } from '../dayDetail/feed';
import { type Fact, type Story, arrow, fmt1, median, when } from '../dayDetail/shared';
import type { Tile } from '../focusStats';
import { DAY, MIN, addDays, atTime, duration, startOfDay, clockHour } from '../format';
import { feedSessions } from '../guidance/feedSessions';
import { suggest, type SuggestInput } from '../guidance/suggest';
import { t } from '../i18n';
import { overlap } from '../stats';
import { isPump, type Ms } from '../types';
import {
	type Base,
	type PeriodDetail,
	MIN_NIGHTS,
	clock,
	dm,
	isWeek,
	mean,
	over,
	periodEnd,
	versus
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

export function feedPeriod(i: Base & { limit: Limit }): PeriodDetail {
	const words = t.periodDetail.feed;
	const dayStory = t.dayDetail.feed.story;
	const first = Math.min(i.days[0], i.prevDays[0] ?? i.days[0]);
	const feeds = i.events.filter(
		(e) =>
			e.type === 'feed' &&
			!e.deleted &&
			!isPump(e) &&
			e.start <= i.now &&
			e.start >= addDays(first, -2)
	);
	const starts = feedSessions(feeds).map((s) => s.start);
	const gaps = gapsOf(starts);
	const count = (from: Ms, to: Ms) => starts.filter((s) => s >= from && s < to).length;
	const nightOf = (d: Ms): [Ms, Ms] => [
		atTime(addDays(d, -1), i.nightStartHour, 0),
		atTime(d, i.nightEndHour, 0)
	];
	// A night counts when it is over and the day around it was logged.
	const nightsOf = (days: Ms[]) =>
		days
			.filter(
				(d) => i.now >= atTime(d, i.nightEndHour, 0) && count(addDays(d, -1), addDays(d, 1)) > 0
			)
			.map((d) => {
				const [a, b] = nightOf(d);
				// a gap belongs to the night when at least half of it lies in it
				const longest = gaps
					.filter((g) => overlap(g.a, g.b, a, b) >= g.len / 2)
					.reduce<(typeof gaps)[number] | null>((m, g) => (!m || g.len > m.len ? g : m), null);
				return { d, feeds: count(a, b), gap: longest?.len ?? 0, longest };
			});
	const nights = nightsOf(i.days);
	const dayCounts = i.days
		.filter((d) => over(i, d) && count(d, addDays(d, 1)) > 0)
		.map((d) => count(atTime(d, i.nightEndHour, 0), atTime(d, i.nightStartHour, 0)));
	const from = i.days[0];
	const to = periodEnd(i);
	const mine = gaps.filter((g) => g.b >= from && g.b < to);

	let story: Story | null = null;
	if (nights.length >= MIN_NIGHTS && dayCounts.length) {
		const withGap = nights.filter((n) => n.gap > 0);
		const lines: string[] = [];
		if (withGap.length) {
			const best = withGap.reduce((m, n) => (n.gap > m.gap ? n : m));
			lines.push(words.longestNightGap(duration(best.gap), dm(best.d)));
		}
		const before = nightsOf(i.prevDays);
		if (before.length >= MIN_NIGHTS) {
			const d = mean(nights.map((n) => n.feeds)) - mean(before.map((n) => n.feeds));
			lines.push(
				Math.abs(d) < 0.25
					? words.nightSimilar(isWeek(i))
					: words.nightChange({
							amount: fmt1(Math.abs(d)),
							n: Math.round(Math.abs(d) * 10) / 10,
							fewer: d < 0,
							week: isWeek(i)
						})
			);
		}
		// The gaps of the period against the limit that held for each (see feedStory).
		const judged = mine
			.map((g) => {
				const s = suggest({
					...i.limit,
					nightStartHour: i.nightStartHour,
					nightEndHour: i.nightEndHour,
					ageDays: i.ageDays - Math.round((startOfDay(to - 1) - startOfDay(g.a)) / DAY),
					now: g.a,
					lastFeedStart: g.a,
					sleepStart: null,
					lastWake: null
				});
				return { ...g, latest: s.latest, gapMin: s.gapMin, own: s.limit === 'own' };
			})
			.filter((g) => g.latest !== null);
		if (judged.length) {
			const late = judged.filter((g) => g.b - g.latest! > 5 * MIN).length;
			const own = judged.every((g) => g.own);
			const value =
				new Set(judged.map((g) => g.gapMin)).size === 1 ? duration(judged[0].gapMin * MIN) : '';
			lines.push(
				late === 0
					? words.allWithin(own, value)
					: words.over({ late, of: judged.length, own, value })
			);
		}
		const band: Fact[] = [
			{
				label: dayStory.longestNightGap,
				value: withGap.length ? duration(mean(withGap.map((n) => n.gap))) : '—'
			},
			{ label: dayStory.atNight, value: `${fmt1(mean(nights.map((n) => n.feeds)))}×` },
			{ label: dayStory.byDay, value: `${fmt1(mean(dayCounts))}×` }
		];
		story = {
			title: dayStory.title,
			hint: words.hint(clockHour(i.nightStartHour), clockHour(i.nightEndHour)),
			band,
			lines
		};
	}

	const tiles: Tile[] = [];
	// Amounts over the days that are over and have a feed (today so far when none
	// is), and the same for the period before, for "than last week".
	const amountsOver = (days: Ms[]) => {
		const sums = days.map((d) => feedAmounts(i, d, addDays(d, 1)));
		const add = (f: (x: (typeof sums)[number]) => number) => sums.reduce((a, x) => a + f(x), 0);
		return {
			n: Math.max(1, days.length),
			left: add((x) => x.left),
			right: add((x) => x.right),
			breast: add((x) => x.breast),
			bottleMl: add((x) => x.bottleMl),
			bottles: add((x) => x.bottles),
			sessions: add((x) => x.sessions)
		};
	};
	const fed = (d: Ms) => count(d, addDays(d, 1)) > 0;
	const doneDays = i.days.filter((d) => over(i, d) && fed(d));
	const cur = amountsOver(doneDays.length ? doneDays : i.days.filter((d) => d <= i.now));
	const prevDone = i.prevDays.filter(fed);
	// Compared whenever the period before has a logged day, as the chips under the hero are.
	const prev = prevDone.length ? amountsOver(prevDone) : null;
	const than = (change: string) => versus(i, change);
	const day = t.dayDetail.feed;
	const ml = (v: number) => `${Math.round(v)} ml`;
	if (cur.breast || !cur.bottles) {
		tiles.push({
			label: words.nursingAverage.label,
			value: words.nursingAverage.value(duration(cur.breast / cur.n)),
			delta: prev?.sessions
				? than(arrow(cur.breast / cur.n, prev.breast / prev.n, duration))
				: undefined
		});
		// Per feeding session, as the hero counts feeds: a top-up is not one of its own.
		tiles.push({
			label: day.avgFeed,
			value: cur.sessions ? duration(cur.breast / cur.sessions) : '—',
			sub: day.oneNursing,
			delta:
				cur.sessions && prev?.sessions
					? than(arrow(cur.breast / cur.sessions, prev.breast / prev.sessions, duration))
					: undefined
		});
	}
	if (cur.bottles)
		tiles.push({
			label: words.bottleADay,
			value: t.report.average(ml(cur.bottleMl / cur.n)),
			sub: words.bottleEach(ml(cur.bottleMl / cur.bottles)),
			delta: prev?.bottles
				? than(arrow(cur.bottleMl / cur.n, prev.bottleMl / prev.n, ml))
				: undefined
		});

	const longest = mine.reduce<(typeof mine)[number] | null>(
		(m, g) => (!m || g.len > m.len ? g : m),
		null
	);
	// The gaps of the period before, pooled the same way, so the change is of this number.
	const gapsBefore = i.prevDays.length
		? gaps.filter((g) => g.b >= i.prevDays[0] && g.b < from)
		: [];
	tiles.push({
		label: day.avgGap,
		// a longer or shorter gap is not better or worse
		plain: true,
		value: mine.length ? duration(mean(mine.map((g) => g.len))) : '—',
		sub: longest
			? words.longestWhen(duration(longest.len), when(longest.a, i.now))
			: day.startToStart,
		delta:
			mine.length && gapsBefore.length
				? than(arrow(mean(mine.map((g) => g.len)), mean(gapsBefore.map((g) => g.len)), duration))
				: undefined
	});
	if (cur.breast) {
		const leftPct = Math.round((cur.left / cur.breast) * 100);
		tiles.push({
			label: day.leftRight,
			value: `${leftPct} / ${100 - leftPct} %`,
			sub: words.sidesADay(duration(cur.left / cur.n), duration(cur.right / cur.n)),
			foot: sideFoot(cur.left / cur.n, cur.right / cur.n)
		});
	}
	const pumpMl = i.events
		.filter((e) => e.type === 'feed' && !e.deleted && isPump(e) && e.start >= from && e.start < to)
		.reduce((a, e) => a + (e.type === 'feed' && e.data.kind === 'pump' ? e.data.ml : 0), 0);
	if (pumpMl) tiles.push({ label: t.feed.pump, value: `${pumpMl} ml`, sub: words.pumpNote });
	// When the long gap of the night usually falls: the hours the parents can sleep.
	const rows: Fact[] = [];
	const pauses = nights.flatMap((n) => (n.longest ? [{ d: n.d, g: n.longest }] : []));
	if (pauses.length >= 5) {
		const from12 = (d: Ms, t: Ms) => (t - atTime(addDays(d, -1), 12, 0)) / MIN + 720;
		rows.push({
			label: words.nightPause,
			value: `${clock(median(pauses.map((p) => from12(p.d, p.g.a))))} – ${clock(median(pauses.map((p) => from12(p.d, p.g.b))))}`
		});
	}
	return { rows, story, tiles };
}
