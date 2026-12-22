// The day view of Sleep: the "Now" rows, the line under the Night card and the tiles.
import {
	DAY,
	HOUR,
	MIN,
	addDays,
	atTime,
	duration,
	shortDate,
	startOfDay,
	time,
	weekdayShort
} from '../format';
import type { Tile } from '../focusStats';
import { NIGHT_FROM_DAYS, isNightSleep, nightEnding } from '../sleepNight';
import { overlap } from '../stats';
import { t } from '../i18n';
import type { Ms } from '../types';
import {
	type Base,
	type Fact,
	arrow,
	dayBefore,
	inDay,
	isToday,
	median,
	quantile,
	range,
	spansEmptyDay,
	to5,
	when
} from './shared';

interface Sleep {
	start: Ms;
	end: Ms;
	running: boolean;
}

const sleepsOf = (i: Base): Sleep[] =>
	i.events
		// nine days back is as far as any number here looks
		.filter(
			(e) => e.type === 'sleep' && !e.deleted && e.start <= i.now && e.start >= addDays(i.day, -9)
		)
		.map((e) => ({ start: e.start, end: e.end ?? i.now, running: e.end === null }))
		.sort((a, b) => a.start - b.start);

const isNap = (i: Base, s: Sleep) =>
	!isNightSleep(s.start, s.end, i.nightStartHour, i.nightEndHour);

/** Naps over the seven days ending on the day shown, with the time awake before each. */
function napWeek(i: Base, sleeps: Sleep[]) {
	const from = addDays(i.day, -6);
	return sleeps
		.filter((s) => !s.running && s.start >= from && s.start < addDays(i.day, 1) && isNap(i, s))
		.map((s) => {
			const before = sleeps.findLast((p) => p.end <= s.start);
			const awake = before ? s.start - before.end : null;
			return { ...s, awake: awake !== null && awake < 8 * HOUR ? awake : null };
		});
}
/** A statement about "usually" needs naps from at least this many days. */
const USUAL_NAP_DAYS = 5;
const napDays = (naps: { start: Ms }[]) => new Set(naps.map((n) => startOfDay(n.start))).size;

export interface SleepNow {
	/** A sleep is running: when it began. */
	asleepSince: Ms | null;
	/** The last finished sleep. */
	last: { start: Ms; end: Ms } | null;
	/** usual(): when the next sleep usually starts (from about 3 months). */
	around?: { at: Ms; kind: 'nap' | 'night' } | null;
	/** usual(): how long this kind of sleep usually lasts. */
	sleepsFor?: { ms: Ms; until: Ms } | null;
}

/** Sleep, "Now": since when the baby is up (or asleep), the last sleep, how long they are usually up. */
export function sleepRows(i: Base, s: SleepNow): Fact[] {
	if (!isToday(i)) return [];
	const words = t.dayDetail.sleep;
	const rows: Fact[] = [];
	if (s.asleepSince !== null) {
		rows.push({
			label: words.asleepSince,
			value: when(s.asleepSince, i.now),
			rest: duration(i.now - s.asleepSince)
		});
		if (s.sleepsFor)
			rows.push({
				label: words.usuallyLasts,
				value: duration(s.sleepsFor.ms),
				rest: words.until(time(s.sleepsFor.until))
			});
		return rows;
	}
	if (!s.last) return rows;
	const up = i.now - s.last.end;
	rows.push({
		label: words.awakeSince,
		value: when(s.last.end, i.now),
		// A day back is a gap in the record, not a baby awake for 29 hours.
		rest: up < DAY ? duration(up) : undefined
	});
	rows.push({ label: words.lastSleep, value: duration(s.last.end - s.last.start) });
	// The middle half of the times the baby was awake before a nap: a fact about
	// their week, not a time to put them down by.
	const awake = napWeek(i, sleepsOf(i)).filter((n) => n.awake !== null);
	if (napDays(awake) >= USUAL_NAP_DAYS) {
		const sorted = awake.map((n) => n.awake!).sort((a, b) => a - b);
		rows.push({
			label: words.usuallyAwake,
			value: range(to5(quantile(sorted, 0.25)), to5(quantile(sorted, 0.75)))
		});
	}
	if (s.around)
		rows.push({
			label: s.around.kind === 'night' ? words.bedtimeAround : words.napAround,
			value: time(s.around.at)
		});
	return rows;
}

/** The night ending on `d` is over: nobody asleep in it and the night hours have passed. */
const nightOver = (i: Base, d: Ms) => {
	const n = nightEnding(i.events, d, i.now, i.nightStartHour, i.nightEndHour);
	return n.sessions.length > 0 && !n.asleep && i.now >= atTime(d, i.nightEndHour, 0) ? n : null;
};

/**
 * Under the Night card: the longest unbroken stretch over the last nights, the
 * number parents of a baby this age watch grow. Null with fewer than three nights.
 */
export function nightStretchLine(i: Base): string | null {
	const nights = Array.from({ length: 7 }, (_, k) => addDays(i.day, -k))
		.map((d) => ({ d, n: nightOver(i, d) }))
		.filter((x): x is { d: Ms; n: NonNullable<ReturnType<typeof nightOver>> } => x.n !== null);
	if (nights.length < 3) return null;
	const avg = nights.reduce((a, x) => a + x.n.longestMs, 0) / nights.length;
	const best = nights.reduce((m, x) => (x.n.longestMs > m.n.longestMs ? x : m));
	const words = t.dayDetail.sleep;
	return words.nightStretch({
		nights: nights.length,
		avg: duration(avg),
		max: duration(best.n.longestMs),
		which:
			best.d === i.day
				? words.lastNight
				: words.nightBefore(`${weekdayShort(best.d)} ${shortDate(best.d)}`)
	});
}

/** Sleep, the tiles: naps, the last 24 h, the longest night stretch, the longest time awake. */
export function sleepTiles(i: Base & { band: [number, number] }): Tile[] {
	const words = t.dayDetail.sleep;
	const sleeps = sleepsOf(i);
	const today = isToday(i);
	const mine = sleeps.filter((s) => inDay(i, s.start));
	const rhythm = i.ageDays >= NIGHT_FROM_DAYS;
	const tiles: Tile[] = [];
	const ref = dayBefore(i);
	// Nothing to compare with when the day before has no sleep logged.
	const loggedBefore = sleeps.some((s) => s.start >= ref.from && s.start < i.day);

	if (rhythm) {
		const naps = mine.filter((s) => isNap(i, s));
		const week = napWeek(i, sleeps).filter((n) => n.end - n.start >= 10 * MIN);
		const usually =
			napDays(week) >= USUAL_NAP_DAYS ? duration(median(week.map((n) => n.end - n.start))) : null;
		const total = naps.reduce((a, s) => a + s.end - s.start, 0);
		// Nap time against yesterday's by this hour, each nap cut at the hour.
		const before = sleeps.filter((s) => s.start >= ref.from && s.start < ref.to && isNap(i, s));
		tiles.push({
			label: words.naps,
			value: `${naps.length}×`,
			sub: [
				naps.length ? words.napsTotal(duration(total)) : '',
				usually ? words.usually(usually) : ''
			]
				.filter(Boolean)
				.join(' · '),
			delta: loggedBefore
				? ref.versus(
						arrow(
							total,
							before.reduce((a, s) => a + Math.min(s.end, ref.to) - s.start, 0),
							duration
						)
					)
				: undefined
		});
	} else {
		tiles.push({
			label: words.sleeps,
			value: `${mine.length}×`,
			sub: mine.length
				? words.average(duration(mine.reduce((a, s) => a + s.end - s.start, 0) / mine.length))
				: '',
			delta: loggedBefore
				? ref.versus(
						arrow(
							mine.length,
							sleeps.filter((s) => s.start >= ref.from && s.start < ref.to).length,
							(v) => String(Math.round(v))
						)
					)
				: undefined
		});
	}

	if (today) {
		const from = i.now - DAY;
		tiles.push({
			label: words.last24h,
			value: duration(sleeps.reduce((a, s) => a + overlap(s.start, s.end, from, i.now), 0)),
			sub: words.band(i.band[0], i.band[1])
		});
	}
	if (rhythm) {
		// The evening's bedtime: its first night sleep before midnight. On an earlier
		// day always, today once the baby is down for the night.
		const bed = mine.find(
			(s) => !isNap(i, s) && new Date(s.start).getHours() >= i.nightStartHour - 2
		);
		if (bed || !today) tiles.push({ label: words.bedtime, value: bed ? time(bed.start) : '—' });
	}

	if (rhythm) {
		const night = nightEnding(i.events, i.day, i.now, i.nightStartHour, i.nightEndHour);
		const longest = night.sessions.reduce<{ start: Ms; end: Ms } | null>(
			(m, s) => (!m || s.end - s.start > m.end - m.start ? s : m),
			null
		);
		const over = nightOver(i, i.day);
		const before = nightOver(i, addDays(i.day, -1));
		tiles.push({
			label: words.longestNight,
			value: longest ? duration(longest.end - longest.start) : '—',
			sub: longest ? t.dayDetail.from(time(longest.start)) : '',
			delta:
				over && before
					? t.dayDetail.versus.nightBefore(arrow(over.longestMs, before.longestMs, duration))
					: undefined
		});
	} else {
		const longest = mine.reduce<Sleep | null>(
			(m, s) => (!m || s.end - s.start > m.end - m.start ? s : m),
			null
		);
		tiles.push({
			label: words.longestSleep,
			value: longest ? duration(longest.end - longest.start) : '—',
			sub: longest ? t.dayDetail.from(time(longest.start)) : ''
		});
	}

	// Awake stretches that end in this day, the morning one included (it starts
	// with the end of a sleep begun yesterday), and the one still going on.
	const stretches: { from: Ms; to: Ms; open: boolean }[] = [];
	let lastEnd = -Infinity;
	for (const sl of sleeps) {
		if (inDay(i, sl.start) && lastEnd > -Infinity)
			stretches.push({ from: lastEnd, to: sl.start, open: false });
		lastEnd = Math.max(lastEnd, sl.end);
	}
	if (today && sleeps.length && !sleeps.some((sl) => sl.running))
		stretches.push({ from: lastEnd, to: i.now, open: true });
	const up = stretches
		.filter((x) => x.to > x.from && !spansEmptyDay(x.from, x.to))
		.reduce<(typeof stretches)[number] | null>(
			(m, x) => (!m || x.to - x.from > m.to - m.from ? x : m),
			null
		);
	tiles.push({
		label: words.longestAwake,
		value: up ? duration(up.to - up.from) : '—',
		sub: up ? (up.open ? words.stillAwake(time(up.from)) : `${time(up.from)} – ${time(up.to)}`) : ''
	});
	return tiles;
}
