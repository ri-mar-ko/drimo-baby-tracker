// The week and month view of Sleep: the nights card, the chart of the longest
// stretches, the nap tiles and the "Usually" rows.
import {
	type Fact,
	type Story,
	arrow,
	fmt1,
	median,
	quantile,
	range,
	to5
} from '../dayDetail/shared';
import type { Tile } from '../focusStats';
import { DAY, HOUR, MIN, addDays, atTime, duration, startOfDay } from '../format';
import { t } from '../i18n';
import { NIGHT_FROM_DAYS, isNightSleep, nightEnding } from '../sleepNight';
import type { Ms } from '../types';
import {
	type Base,
	type PeriodDetail,
	MIN_NAPS,
	MIN_NIGHTS,
	clock,
	dm,
	isWeek,
	mean,
	over,
	periodEnd,
	versus
} from './shared';

/** The nights ending on these days that are over and have sleep logged. */
function nightsOf(i: Base, days: Ms[]) {
	return days
		.map((d) => ({ d, n: nightEnding(i.events, d, i.now, i.nightStartHour, i.nightEndHour) }))
		.filter(
			(x) => x.n.sessions.length > 0 && !x.n.asleep && i.now >= atTime(x.d, i.nightEndHour, 0)
		);
}

export function sleepPeriod(i: Base): PeriodDetail {
	// Before a day and night rhythm there are no naps and nights to tell apart.
	if (i.ageDays < NIGHT_FROM_DAYS) return { rows: [], story: null, tiles: [] };
	const words = t.periodDetail.sleep;
	const nights = nightsOf(i, i.days);
	const rows: Fact[] = [];
	const tiles: Tile[] = [];
	let story: Story | null = null;

	let nightChart: PeriodDetail['nightChart'];
	if (nights.length >= MIN_NIGHTS) {
		const longest = nights.map((x) => x.n.longestMs);
		const best = nights.reduce((m, x) => (x.n.longestMs > m.n.longestMs ? x : m));
		const total = mean(nights.map((x) => x.n.totalMs));
		const wakes = mean(nights.map((x) => x.n.wakeUps));
		// Against the period before, as trend marks under the numbers. Not when that
		// period lies before the age at which the app tells nights from naps.
		const prevAge = i.ageDays - i.days.length;
		const before = prevAge >= NIGHT_FROM_DAYS ? nightsOf(i, i.prevDays) : [];
		const trend = (cur: number, ref: number, format: (v: number) => string, plain = false) =>
			before.length < MIN_NIGHTS
				? undefined
				: {
						dir:
							format(Math.abs(cur - ref)) === format(0)
								? ('same' as const)
								: cur > ref
									? ('up' as const)
									: ('down' as const),
						amount: format(Math.abs(cur - ref)),
						plain
					};
		story = {
			title: words.title,
			hint: words.hint(nights.length),
			band: [
				{
					label: words.nightSleep,
					value: duration(total),
					trend: trend(total, mean(before.map((x) => x.n.totalMs)), duration)
				},
				{
					label: words.longestStretch,
					value: duration(mean(longest)),
					trend: trend(mean(longest), mean(before.map((x) => x.n.longestMs)), duration)
				},
				{
					label: words.wakeUps,
					value: `${fmt1(wakes)}×`,
					// more or fewer wakings is not better or worse by itself
					trend: trend(wakes, mean(before.map((x) => x.n.wakeUps)), fmt1, true)
				}
			],
			lines: [],
			note: before.length >= MIN_NIGHTS ? words.arrows(isWeek(i)) : undefined
		};
		nightChart = {
			hours: i.days.map((d) => {
				const x = nights.find((n) => n.d === d);
				return x ? x.n.longestMs / HOUR : null;
			}),
			avgH: mean(longest) / HOUR,
			note: words.chartNote({
				avg: duration(mean(longest)),
				max: duration(best.n.longestMs),
				day: dm(best.d)
			}),
			detail: i.days.map((d) => {
				const x = nights.find((n) => n.d === d);
				return x ? words.chartLongest(duration(x.n.longestMs)) : words.noNight;
			})
		};
	}

	// Naps of the days that are over (all the days so far when none is).
	const done = i.days.filter((d) => over(i, d));
	const from = (done.length ? done : i.days)[0];
	const to = done.length ? addDays(done.at(-1)!, 1) : periodEnd(i);
	const sleeps = i.events
		.filter(
			(e) =>
				e.type === 'sleep' &&
				!e.deleted &&
				e.end !== null &&
				e.start >= Math.min(from, i.prevDays[0] ?? from) - DAY
		)
		.map((e) => ({ start: e.start, end: e.end! }))
		.sort((a, b) => a.start - b.start);
	const napsIn = (a: Ms, b: Ms) => {
		const naps = sleeps.filter(
			(s) =>
				s.start >= a &&
				s.start < b &&
				!isNightSleep(s.start, s.end, i.nightStartHour, i.nightEndHour)
		);
		const real = naps.map((s) => s.end - s.start).filter((ms) => ms >= 10 * MIN);
		return {
			naps,
			real,
			total: naps.reduce((x, s) => x + s.end - s.start, 0),
			// Days with any sleep logged: a day without entries is not a day without naps.
			logged: new Set(
				sleeps.filter((s) => s.start >= a && s.start < b).map((s) => startOfDay(s.start))
			).size
		};
	};
	const { naps, real, total, logged } = napsIn(from, to);
	// The period before, whole, for "than last week": only when enough of it was logged.
	const before = i.prevDays.length ? napsIn(i.prevDays[0], addDays(i.prevDays.at(-1)!, 1)) : null;
	const prev = before && before.logged >= MIN_NIGHTS ? before : null;
	if (logged) {
		tiles.push({
			label: words.naps,
			value: t.report.average(`${fmt1(naps.length / logged)}×`),
			sub: words.napsADay(duration(total / logged)),
			delta: prev ? versus(i, arrow(total / logged, prev.total / prev.logged, duration)) : undefined
		});
	}
	if (real.length >= MIN_NAPS) {
		tiles.push({
			label: words.napLength,
			value: duration(median(real)),
			sub: words.fromTo(duration(Math.min(...real)), duration(Math.max(...real))),
			delta:
				prev && prev.real.length >= MIN_NAPS
					? versus(i, arrow(median(real), median(prev.real), duration))
					: undefined
		});
	}
	const awake = naps
		.map((s) => {
			const before = sleeps.findLast((p) => p.end <= s.start);
			return before ? s.start - before.end : null;
		})
		.filter((ms): ms is number => ms !== null && ms < 8 * HOUR)
		.sort((a, b) => a - b);
	if (nights.length >= MIN_NIGHTS) {
		// The middle half of the bedtimes and mornings, by the clock.
		const beds = nights
			.map((x) => (x.n.fellAsleep! - atTime(addDays(x.d, -1), 12, 0)) / MIN + 720)
			.sort((a, b) => a - b);
		const mornings = nights.map((x) => (x.n.wokeUp! - x.d) / MIN).sort((a, b) => a - b);
		const span = (xs: number[]) => {
			const [a, b] = [clock(quantile(xs, 0.25)), clock(quantile(xs, 0.75))];
			return a === b ? a : `${a} – ${b}`;
		};
		rows.push({ label: words.bedtime, value: span(beds) });
		rows.push({ label: words.morning, value: span(mornings) });
	}
	// The middle half of the times the baby was awake before a nap.
	if (awake.length >= 8)
		rows.push({
			label: words.awakeBefore,
			value: range(to5(quantile(awake, 0.25)), to5(quantile(awake, 0.75)))
		});
	return { rows, story, tiles, nightChart };
}
