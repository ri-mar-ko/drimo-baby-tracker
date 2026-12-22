// Summary numbers for the focused per-type views (day / week / month).
import { dateFormatter, t } from './i18n';
import { ago, fmt1, when as whenAt } from './dayDetail';
import { DAY, addDays, MIN, duration, startOfDay, time } from './format';
import { diaperTargets, lookup, tummyTargetMin } from './guidance/tables';
import { feedSessions } from './guidance/feedSessions';
import type { FocusType, Period } from './periods';
import { daySummary, segmentMin, tummyMs, type DaySummary } from './stats';
import { isPump, type BabyEvent, type Ms, type PooColor } from './types';

export interface Tile {
	label: string;
	value: string;
	sub?: string;
	/** Change vs the comparison basis, e.g. "↑ 25 min vs. yesterday". */
	delta?: string;
	/** The change is neither better nor worse (a gap between feeds): its arrow stays grey. */
	plain?: boolean;
	/** A footer that is not a change: which breast got more (the arrow points to it). */
	foot?: { icon: 'left' | 'right' | 'even'; amount: string; against: string };
}

export interface FocusStats {
	hero: string;
	/** Diapers: the two numbers of the hero, to draw with their icons. */
	heroCounts?: { wet: string; dirty: string };
	heroSub: string;
	/** Hero comparisons, e.g. vs yesterday and vs the 7-day average. */
	comparisons: string[];
	/** Those of them that are neither better nor worse (how many dirty diapers): grey arrows. */
	plainComparisons?: string[];
	tiles: Tile[];
	sums: DaySummary[];
	colors?: { color: PooColor; count: number }[];
}

interface Input {
	type: FocusType;
	period: Period;
	events: BabyEvent[];
	days: Ms[];
	prevDays: Ms[];
	/** Longer reference: 7 days before (day), 4 weeks (week), ~3 months (month). */
	refDays: Ms[];
	now: Ms;
	/** Age on the period's last day, or today while the period is still running. */
	ageDays: number;
	nightStartHour: number;
	nightEndHour: number;
	/** The parents said the baby rolls or crawls: tummy time has no daily target. */
	mobile?: boolean;
}

const dayFmt = dateFormatter({
	weekday: 'short',
	day: 'numeric',
	month: 'numeric'
});

/**
 * A gap that holds a whole calendar day says that day was not logged, not that
 * the baby went without sleep or food; it is left out of the longest gap.
 */
const spansEmptyDay = (a: Ms, b: Ms) => addDays(startOfDay(a), 2) <= b;

/** `now`'s time of day on `day`. */
const sameClock = (day: Ms, now: Ms) => {
	const t = new Date(now);
	return new Date(day).setHours(t.getHours(), t.getMinutes(), t.getSeconds(), t.getMilliseconds());
};

export function focusStats(i: Input): FocusStats {
	const summarize = (d: Ms) =>
		daySummary(i.events, d, Math.min(i.now, addDays(d, 1)), i.nightStartHour, i.nightEndHour);
	const sums = i.days.map(summarize);
	const from = i.days[0];
	const to = addDays(i.days[i.days.length - 1], 1);
	const single = i.period === 'day';

	// Averages use complete days; fall back to whatever exists (e.g. only today).
	// A day counts when this type was logged on it: a day with sleep entries and
	// no diaper entries was not a day without diapers. Tummy time is the
	// exception: on a day with any entry at all, none of it is a real zero.
	const hasData = (s: DaySummary) =>
		i.type === 'diaper'
			? s.diapers > 0
			: i.type === 'feed'
				? s.feeds > 0
				: i.type === 'sleep'
					? s.sleepMs > 0
					: s.tummyMs > 0 || s.feeds > 0 || s.sleepMs > 0 || s.wet + s.dirty > 0;
	const isComplete = (d: Ms, s: DaySummary) => addDays(d, 1) <= i.now && hasData(s);
	const pick = (list: Ms[], ss: DaySummary[]) => {
		const all = list.map((d, k) => ({ d, s: ss[k] }));
		const complete = all.filter((x) => isComplete(x.d, x.s));
		return complete.length ? complete : all.filter((x) => hasData(x.s));
	};
	const basePicked = pick(i.days, sums);
	const base = basePicked.map((x) => x.s);
	const baseDays = basePicked.map((x) => x.d);
	const inBaseDays = (e: BabyEvent) =>
		baseDays.some((d) => e.start >= d && e.start < addDays(d, 1));
	/** A count over the averaged days, per day. */
	const perBaseDay = (n: number) => n / Math.max(1, baseDays.length);
	const avg = (list: DaySummary[], f: (s: DaySummary) => number) =>
		list.length ? list.reduce((a, s) => a + f(s), 0) / list.length : null;
	// A running week or month without one complete day with entries: the numbers
	// are today's so far, not an average, and nothing is compared with them.
	const partialOnly =
		!single &&
		i.days.some((d) => addDays(d, 1) > i.now) &&
		!i.days.some((d, k) => isComplete(d, sums[k]));
	const words = t.focusStats;

	// The age on each day, for targets that change with age.
	const ageDay = startOfDay(Math.min(i.now, to - 1));
	const ageOn = (d: Ms) => i.ageDays - Math.round((ageDay - d) / DAY);

	// Comparison bases. A day that is still running (today) is compared with
	// other days *up to the same time of day*, otherwise today always looks low.
	const today = single && i.now < addDays(i.days[0], 1);
	const endOn = (d: Ms) => (today ? Math.min(addDays(d, 1), sameClock(d, i.now)) : addDays(d, 1));
	const until = (d: Ms) => {
		const end = endOn(d);
		const evs = i.events
			.filter((e) => e.start < end)
			.map((e): BabyEvent => {
				if (e.end !== null && e.end <= end) return e;
				// A breastfeed is counted by its sides: cut those at the hour too.
				if (e.type === 'feed' && e.data.kind === 'breast')
					return {
						...e,
						end,
						data: {
							...e.data,
							segments: e.data.segments
								.filter((x) => x.start < end)
								.map((x) => (x.end === null || x.end > end ? { ...x, end } : x))
						}
					};
				return { ...e, end } as BabyEvent;
			});
		return daySummary(evs, d, end, i.nightStartHour, i.nightEndHour);
	};
	const curBase = single ? [until(i.days[0])] : base;
	// A day counts when it was logged at all: nothing by this hour is a real zero,
	// not a missing day (or the comparison would vanish every morning).
	const logged = (d: Ms) => hasData(summarize(d));
	const prevBase = single
		? [i.prevDays[0]].filter(logged).map(until)
		: pick(i.prevDays, i.prevDays.map(summarize)).map((x) => x.s);
	const refBase = single
		? i.refDays.filter(logged).map(until)
		: pick(i.refDays, i.refDays.map(summarize)).map((x) => x.s);
	const prevLabel = single
		? today
			? words.versus.yesterdayByNow
			: words.versus.dayBefore
		: i.period === 'week'
			? words.versus.lastWeek
			: words.versus.lastMonth;
	const refLabel = single
		? words.versus.avg7Days
		: i.period === 'week'
			? words.versus.avg4Weeks
			: words.versus.avg3Months;

	const change = (cur: number | null, ref: number | null, format: (v: number) => string) => {
		if (cur === null || ref === null || partialOnly) return null;
		const d = cur - ref;
		if (Math.abs(d) < 1e-9 || format(Math.abs(d)) === format(0)) return words.same;
		return `${d > 0 ? '↑' : '↓'} ${format(Math.abs(d))}`;
	};
	/** Hero comparisons for the type's main number. */
	function comparisons(f: (s: DaySummary) => number, format: (v: number) => string) {
		const cur = avg(curBase, f);
		const out: string[] = [];
		const a = change(cur, avg(prevBase, f), format);
		if (a) out.push(prevLabel(a));
		const b = change(cur, avg(refBase, f), format);
		if (b) out.push(refLabel(b));
		return out;
	}
	/** Small change line for a tile, vs the previous day / period. */
	const tileDelta = (f: (s: DaySummary) => number, format: (v: number) => string) => {
		const c = change(avg(curBase, f), avg(prevBase, f), format);
		if (!c) return undefined;
		if (single) return (today ? t.dayDetail.versus.yesterday : t.dayDetail.versus.previous)(c);
		return t.periodDetail.versus(i.period === 'week', c);
	};
	/** "avg 2 h 10 min" for an average; the plain value for one day or today so far. */
	const avgOf = (value: string) => (single || partialOnly ? value : t.report.average(value));

	const inPeriod = (e: BabyEvent) => e.start >= from && e.start < to && !e.deleted;
	// Pumping is logged under feed but is not a feed.
	const ofType = i.events
		.filter((e) => e.type === i.type && !isPump(e) && inPeriod(e))
		.sort((a, b) => a.start - b.start);

	const out = (
		hero: string,
		heroSub: string,
		cmp: string[],
		tiles: Tile[],
		extra: Partial<FocusStats> = {}
	): FocusStats => ({
		hero,
		heroSub,
		comparisons: cmp,
		tiles,
		sums,
		...extra
	});

	if (i.type === 'sleep') {
		const sleeps = ofType.map((e) => ({ start: e.start, end: e.end ?? i.now }));
		const longest = sleeps.reduce(
			(m, s) => (s.end - s.start > m.len ? { len: s.end - s.start, at: s.start } : m),
			{ len: 0, at: 0 }
		);
		let awake = 0;
		for (let k = 1; k < sleeps.length; k++) {
			const [a, b] = [sleeps[k - 1].end, sleeps[k].start];
			if (!spansEmptyDay(a, b)) awake = Math.max(awake, b - a);
		}
		const avgLen = sleeps.length
			? sleeps.reduce((a, s) => a + s.end - s.start, 0) / sleeps.length
			: 0;
		const total = avg(base, (s) => s.sleepMs) ?? 0;

		const tiles: Tile[] = [
			{
				label: words.sleep.atNight,
				value: `${duration(avg(base, (s) => s.nightSleepMs) ?? 0)}`,
				sub: words.sleep.byDay(duration(avg(base, (s) => s.daySleepMs) ?? 0)),
				delta: tileDelta((s) => s.nightSleepMs, duration)
			},
			{
				label: words.sleep.longestStretch,
				value: duration(longest.len),
				// Over a week this is the longest of the period; a change of the daily
				// average would be the change of another number.
				delta: single ? tileDelta((s) => s.longestSleepMs, duration) : undefined,
				sub: longest.at
					? words.fromAt(single ? '' : dayFmt.format(longest.at), time(longest.at))
					: ''
			},
			{
				label: words.sleep.count,
				value: single ? String(sleeps.length) : fmt1(perBaseDay(ofType.filter(inBaseDays).length)),
				sub: single ? '' : words.perDay(partialOnly)
			},
			{ label: words.sleep.avgLength, value: duration(avgLen), sub: words.sleep.perSleep },
			{
				label: t.dayDetail.sleep.longestAwake,
				value: duration(awake),
				sub: words.sleep.betweenSleeps
			}
		];
		return out(
			avgOf(duration(total)),
			words.sleep.heroSub(partialOnly),
			comparisons((s) => s.sleepMs, duration),
			tiles
		);
	}

	if (i.type === 'feed') {
		// Gaps between feeding sessions: a top-up is not a new feed.
		const starts = feedSessions(ofType).map((x) => x.start);
		let maxGap = { len: 0, at: 0 };
		let gapSum = 0;
		let gapCount = 0;
		for (let k = 1; k < starts.length; k++) {
			if (spansEmptyDay(starts[k - 1], starts[k])) continue;
			const g = starts[k] - starts[k - 1];
			gapSum += g;
			gapCount++;
			if (g > maxGap.len) maxGap = { len: g, at: starts[k - 1] };
		}
		const avgGap = gapCount ? gapSum / gapCount : 0;
		// Clock minutes per side, as the journal row shows each feed.
		let left = 0;
		let right = 0;
		let bottleMl = 0;
		const breastSessions = feedSessions(
			ofType.filter((e) => e.type === 'feed' && e.data.kind === 'breast')
		).length;
		for (const e of ofType) {
			if (e.type !== 'feed') continue;
			if (e.data.kind === 'breast') {
				left += segmentMin(e.data.segments, 'L', i.now) * MIN;
				right += segmentMin(e.data.segments, 'R', i.now) * MIN;
			} else if (e.data.kind === 'bottle') bottleMl += e.data.ml;
		}
		const breastTotal = left + right;
		const perDay = avg(base, (s) => s.feeds) ?? 0;
		const leftPct = breastTotal ? Math.round((left / breastTotal) * 100) : 0;
		const tiles: Tile[] = [
			{
				label: t.dayDetail.feed.avgGap,
				value: gapCount ? duration(avgGap) : '—',
				sub: t.dayDetail.feed.startToStart
			},
			{
				label: words.feed.longestGap,
				value: maxGap.len ? duration(maxGap.len) : '—',
				sub: maxGap.at ? words.fromAt(single ? '' : dayFmt.format(maxGap.at), time(maxGap.at)) : ''
			},
			{
				label: single
					? t.dayDetail.feed.nursingTotal
					: partialOnly
						? words.feed.nursingToday
						: t.periodDetail.feed.nursingADay,
				// The averaged days only, the same days the hero and the report use.
				value: duration(single ? breastTotal : (avg(base, (s) => s.breastMs) ?? 0)),
				delta: tileDelta((s) => s.breastMs, duration)
			},
			{
				label: t.dayDetail.feed.avgFeed,
				// Per feeding session, as the hero counts feeds: a top-up is not one of its own.
				value: breastSessions ? duration(breastTotal / breastSessions) : '—',
				sub: words.feed.nursingLength
			},
			{
				label: t.dayDetail.feed.leftRight,
				// The right side is the rest, so the two always make 100.
				value: breastTotal ? `${leftPct} / ${100 - leftPct} %` : '—',
				sub: t.dayDetail.feed.sideTimes(duration(left), duration(right))
			}
		];
		if (bottleMl)
			tiles.push({
				label: t.feed.bottle,
				value: `${bottleMl} ml`,
				sub: single ? '' : words.feed.inPeriod
			});
		const pumpMl = sums.reduce((a, s) => a + s.pumpMl, 0);
		if (pumpMl)
			tiles.push({
				label: t.feed.pump,
				value: `${pumpMl} ml`,
				sub: single ? t.dayDetail.feed.notAFeed : words.feed.inPeriod
			});
		return out(
			single ? `${starts.length}×` : avgOf(`${fmt1(perDay)}×`),
			words.feed.heroSub(partialOnly),
			comparisons((s) => s.feeds, fmt1),
			tiles
		);
	}

	if (i.type === 'diaper') {
		const target = diaperTargets(i.ageDays + 1);
		const wet = avg(base, (s) => s.wet) ?? 0;
		const dirty = avg(base, (s) => s.dirty) ?? 0;
		const counts = new Map<PooColor, number>();
		for (const e of ofType)
			if (e.type === 'diaper' && e.data.color)
				counts.set(e.data.color, (counts.get(e.data.color) ?? 0) + 1);
		// The period still runs: the last poo, counted from now. A past period: the
		// last one in it, by its date; "… ago" from now would read as the latest.
		const running = to > i.now;
		const lastDirty = i.events
			.filter(
				(e) =>
					e.type === 'diaper' &&
					!e.deleted &&
					e.data.dirty &&
					e.start <= i.now &&
					(running || (e.start >= from && e.start < to))
			)
			.reduce((m, e) => Math.max(m, e.start), 0);
		// Wet and dirty each against the day or period before: the hero shows both.
		const versus = (f: (s: DaySummary) => number) =>
			change(avg(curBase, f), avg(prevBase, f), fmt1);
		const [cw, cd] = [versus((s) => s.wet), versus((s) => s.dirty)];
		// ...and the wet ones against the longer average, as the other pages do.
		const cr = change(
			avg(curBase, (s) => s.wet),
			avg(refBase, (s) => s.wet),
			fmt1
		);
		// How many dirty diapers is neither better nor worse: its arrow stays grey.
		const dirtyCmp = cd ? words.diaper.dirty(cd) : null;
		const cmp = [
			cw && words.diaper.wet(prevLabel(cw)),
			dirtyCmp,
			cr && words.diaper.wet(refLabel(cr))
		].filter((x): x is string => !!x);
		// Each day against the minimum for the baby's age on that day; after the
		// first year there is no minimum and the day is not counted.
		const completeDays = i.days
			.map((d, k) => ({ d, s: sums[k], min: diaperTargets(ageOn(d) + 1).wet }))
			.filter((x) => isComplete(x.d, x.s) && x.min > 0);
		const under = completeDays.filter((x) => x.s.wet < x.min).length;
		const tiles: Tile[] = [
			{
				label: t.diaper.wet,
				value: single ? String(sums[0].wet) : fmt1(wet),
				sub: target.wet ? words.diaper.minADay(target.wet) : '',
				delta: tileDelta((s) => s.wet, fmt1)
			},
			{
				label: t.diaper.dirty,
				value: single ? String(sums[0].dirty) : fmt1(dirty),
				sub: target.dirty ? words.diaper.minADay(target.dirty) : words.diaper.fewerLater,
				delta: tileDelta((s) => s.dirty, fmt1)
			},
			{
				label: words.diaper.total,
				value: String(ofType.length),
				sub: single ? '' : words.avgPerDay(fmt1(avg(base, (s) => s.diapers) ?? 0), partialOnly)
			},
			{
				label: t.dayDetail.diaper.lastDirty,
				value: lastDirty ? (running ? ago(lastDirty, i.now) : whenAt(lastDirty, i.now)) : '—',
				sub: lastDirty && running ? whenAt(lastDirty, i.now) : ''
			}
		];
		if (!single && completeDays.length) {
			tiles.push({
				label: words.diaper.daysUnder,
				value: t.periodDetail.xOfY(under, completeDays.length),
				sub: words.diaper.fewerWet
			});
		}
		return out(
			single ? `${sums[0].wet} · ${sums[0].dirty}` : avgOf(`${fmt1(wet)} · ${fmt1(dirty)}`),
			single ? words.diaper.heroSubDay(sums[0].diapers) : words.diaper.heroSub(partialOnly),
			cmp,
			tiles,
			{
				plainComparisons: dirtyCmp ? [dirtyCmp] : [],
				heroCounts: single
					? { wet: String(sums[0].wet), dirty: String(sums[0].dirty) }
					: { wet: avgOf(fmt1(wet)), dirty: fmt1(dirty) },
				colors: [...counts.entries()]
					.map(([color, count]) => ({ color, count }))
					.sort((a, b) => b.count - a.count)
			}
		);
	}

	// tummy
	const target = i.mobile ? null : lookup(tummyTargetMin, i.ageDays);
	// On the tummy only: pauses are left out, as in the hero.
	const sessions = ofType.map((e) => (e.type === 'tummy' ? tummyMs(e, i.now) : 0));
	const perDay = avg(base, (s) => s.tummyMs) ?? 0;
	// Each day against the target for the baby's age on that day.
	const completeDays = i.days
		.map((d, k) => ({ d, s: sums[k] }))
		.filter((x) => isComplete(x.d, x.s));
	const met = completeDays.filter(
		(x) => x.s.tummyMs >= lookup(tummyTargetMin, ageOn(x.d)) * MIN
	).length;
	const tiles: Tile[] = [
		{
			label: words.tummy.count,
			value: single ? String(sessions.length) : fmt1(perBaseDay(ofType.filter(inBaseDays).length)),
			sub: single ? '' : words.perDay(partialOnly)
		},
		{
			label: words.tummy.avgSession,
			value: duration(sessions.length ? sessions.reduce((a, b) => a + b, 0) / sessions.length : 0)
		},
		{ label: words.tummy.longestSession, value: duration(Math.max(0, ...sessions)) }
	];
	if (target !== null) {
		tiles.push({
			label: words.tummy.target,
			value: `${target} min`,
			sub: words.tummy.targetSub
		});
		if (!single && completeDays.length)
			tiles.push({
				label: words.tummy.daysMet,
				value: t.periodDetail.xOfY(met, completeDays.length)
			});
	}
	return out(
		single ? duration(sums[0].tummyMs) : avgOf(duration(perDay)),
		words.tummy.heroSub(partialOnly, target),
		comparisons((s) => s.tummyMs, duration),
		tiles
	);
}
