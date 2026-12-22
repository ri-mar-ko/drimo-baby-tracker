// The report for the doctor: a factual summary of the last 7 or 14 local
// calendar days. Numbers only, no judgements. Averages use complete days with
// entries (today is still running), the same basis as the Overview pages.
import {
	DAY,
	HOUR,
	addDays,
	ageDays,
	ageLabel,
	duration,
	shortDate,
	startOfDay,
	time,
	weekdayShort
} from './format';
import { eventTitle } from './eventText';
import { feedSessions } from './guidance/feedSessions';
import { currentLang, dateFormatter, numberFormatter, t } from './i18n';
import { daySummary } from './stats';
import type { BabyEvent, BabyProfile, EventOf, Ms, PooColor } from './types';

export type ReportLength = 7 | 14 | 30;

/** Stool colours that Home raises as an alert (see guidance/alerts.ts). */
export const FLAGGED_STOOL: readonly PooColor[] = ['pale', 'red'];

export interface Stat {
	avg: number;
	min: number;
	max: number;
}

export interface ReportDay {
	day: Ms;
	/** Today: counted up to now, left out of the averages. */
	partial: boolean;
	hasData: boolean;
	feeds: number;
	breastMs: number;
	bottleMl: number;
	/** Pumped milk; pumping is not a feed. */
	pumpMl: number;
	sleepMs: number;
	nightSleepMs: number;
	daySleepMs: number;
	wet: number;
	dirty: number;
	vitaminD: boolean;
}

export interface Measurement {
	t: Ms;
	weightG?: number;
	lengthCm?: number;
	headCm?: number;
}

export interface Report {
	from: Ms;
	now: Ms;
	length: ReportLength;
	days: ReportDay[];
	/** Days the averages are taken from. */
	basis: number;
	feed: {
		sessions: number;
		perDay: Stat | null;
		breastMsPerDay: Stat | null;
		bottleMlPerDay: Stat | null;
		/** Pumping in the range, apart from the feeds: it is not one. */
		pump: { count: number; ml: number } | null;
		avgGapMs: number | null;
		longestGap: { ms: number; from: Ms; to: Ms } | null;
	};
	sleep: {
		perDay: Stat | null;
		nightMs: number | null;
		dayMs: number | null;
		longest: { ms: number; start: Ms; running: boolean } | null;
	};
	diaper: {
		count: number;
		wet: Stat | null;
		dirty: Stat | null;
		colors: { color: PooColor; count: number; flagged: boolean; times: Ms[] }[];
	};
	growth: {
		inRange: Measurement[];
		latestWeight: { t: Ms; g: number } | null;
		/** Grams per week between the two latest weighings. */
		perWeekG: number | null;
		perWeekSince: Ms | null;
		birthWeightG: number | null;
		latestLength: { t: Ms; cm: number } | null;
		latestHead: { t: Ms; cm: number } | null;
	};
	temps: { t: Ms; celsius: number }[];
	vitaminD: { days: number; times: Ms[] };
	/** Each medicine by name, as the parents wrote it; most given first. */
	medicines: { name: string; times: { t: Ms; dose?: string }[] }[];
	notes: { t: Ms; label: string; text: string }[];
}

interface Input {
	events: BabyEvent[];
	baby: BabyProfile;
	now: Ms;
	length: ReportLength;
}

function stat(values: number[]): Stat | null {
	if (!values.length) return null;
	return {
		avg: values.reduce((a, b) => a + b, 0) / values.length,
		min: Math.min(...values),
		max: Math.max(...values)
	};
}

const byStart = (a: { start: Ms }, b: { start: Ms }) => a.start - b.start;

export function buildReport({ events, baby, now, length }: Input): Report {
	const today = startOfDay(now);
	// Not before the birth: a 5-day-old has 5 days, not 9 empty ones ahead of them.
	const [by, bm, bd] = baby.birthDate.split('-').map(Number);
	const birth = new Date(by, bm - 1, bd).getTime();
	const from = Math.min(today, Math.max(addDays(today, -(length - 1)), birth || 0));
	// Nothing deleted and nothing planned ahead of now.
	const live = events.filter((e) => !e.deleted && e.start <= now);
	const inRange = live.filter((e) => e.start >= from).sort(byStart);
	const of = <K extends BabyEvent['type']>(type: K) =>
		inRange.filter((e): e is EventOf<K> => e.type === type);

	const dayCount = Math.round((today - from) / DAY) + 1;
	const days: ReportDay[] = Array.from({ length: dayCount }, (_, k) => {
		const day = addDays(from, k);
		const next = addDays(day, 1);
		const s = daySummary(
			live,
			day,
			Math.min(now, next),
			baby.nightStartHour ?? 21,
			baby.nightEndHour ?? 7
		);
		return {
			day,
			partial: next > now,
			hasData: s.feeds > 0 || s.sleepMs > 0 || s.wet + s.dirty > 0,
			feeds: s.feeds,
			breastMs: s.breastMs,
			bottleMl: s.bottleMl,
			pumpMl: s.pumpMl,
			sleepMs: s.sleepMs,
			nightSleepMs: s.nightSleepMs,
			daySleepMs: s.daySleepMs,
			wet: s.wet,
			dirty: s.dirty,
			vitaminD: s.vitaminD
		};
	});
	const complete = days.filter((d) => !d.partial && d.hasData);
	const base = complete.length ? complete : days.filter((d) => d.hasData);
	const over = (f: (d: ReportDay) => number) => stat(base.map(f));

	// Feeding: a top-up within the hour belongs to its session, as in the app.
	const feeds = of('feed').filter((e) => e.data.kind !== 'pump');
	const starts = feedSessions(feeds).map((s) => s.start);
	let longestGap: Report['feed']['longestGap'] = null;
	for (let k = 1; k < starts.length; k++) {
		const ms = starts[k] - starts[k - 1];
		if (!longestGap || ms > longestGap.ms) longestGap = { ms, from: starts[k - 1], to: starts[k] };
	}
	const hasBreast = feeds.some((e) => e.data.kind === 'breast');
	const hasBottle = feeds.some((e) => e.data.kind === 'bottle');
	const pumps = of('feed').flatMap((e) => (e.data.kind === 'pump' ? [e.data.ml] : []));

	// Sleep: the longest stretch that started in the range; a running one counts to now.
	let longest: Report['sleep']['longest'] = null;
	for (const e of of('sleep')) {
		const ms = (e.end ?? now) - e.start;
		if (!longest || ms > longest.ms) longest = { ms, start: e.start, running: e.end === null };
	}
	const sleepStat = days.some((d) => d.sleepMs > 0) ? over((d) => d.sleepMs) : null;

	// Diapers and the colours seen.
	const diapers = of('diaper');
	const colorMap = new Map<PooColor, Ms[]>();
	for (const e of diapers)
		if (e.data.color) colorMap.set(e.data.color, [...(colorMap.get(e.data.color) ?? []), e.start]);
	const colors = [...colorMap.entries()]
		.map(([color, times]) => ({
			color,
			count: times.length,
			flagged: FLAGGED_STOOL.includes(color),
			times
		}))
		.sort((a, b) => Number(b.flagged) - Number(a.flagged) || b.count - a.count);

	// Growth: in-range measurements plus the latest values overall.
	const growth = live.filter((e): e is EventOf<'growth'> => e.type === 'growth').sort(byStart);
	const weights = growth.filter((e) => !!e.data.weightG);
	const gain = weeklyGain(weights.map((e) => ({ t: e.start, g: e.data.weightG! })));
	const last = weights.at(-1);
	const latestOf = (k: 'lengthCm' | 'headCm') => {
		const e = growth.findLast((g) => !!g.data[k]);
		return e ? { t: e.start, cm: e.data[k]! } : null;
	};

	// Notes: the note on any entry, plus the stand-alone notes.
	const notes = inRange
		.filter((e) => e.note?.trim())
		.map((e) => ({
			t: e.start,
			label: e.type === 'note' ? t.types.note : eventTitle(e),
			text: e.note!.trim()
		}));

	const vitamin = of('vitaminD').map((e) => e.start);
	// Same name in another case is the same medicine; the first spelling is kept.
	const meds = new Map<string, Report['medicines'][number]>();
	const lang = currentLang();
	for (const e of of('medicine')) {
		const name = e.data.name.trim() || t.types.medicine;
		const key = name.toLocaleLowerCase(lang);
		const m = meds.get(key) ?? { name, times: [] };
		m.times.push(e.data.dose?.trim() ? { t: e.start, dose: e.data.dose.trim() } : { t: e.start });
		meds.set(key, m);
	}
	const medicines = [...meds.values()].sort(
		(a, b) => b.times.length - a.times.length || a.name.localeCompare(b.name, lang)
	);

	return {
		from,
		now,
		length,
		days,
		basis: base.length,
		feed: {
			sessions: starts.length,
			perDay: starts.length ? over((d) => d.feeds) : null,
			breastMsPerDay: hasBreast ? over((d) => d.breastMs) : null,
			bottleMlPerDay: hasBottle ? over((d) => d.bottleMl) : null,
			pump: pumps.length ? { count: pumps.length, ml: pumps.reduce((a, b) => a + b, 0) } : null,
			avgGapMs: starts.length > 1 ? (starts.at(-1)! - starts[0]) / (starts.length - 1) : null,
			longestGap
		},
		sleep: {
			perDay: sleepStat,
			nightMs: sleepStat ? over((d) => d.nightSleepMs)!.avg : null,
			dayMs: sleepStat ? over((d) => d.daySleepMs)!.avg : null,
			longest
		},
		diaper: {
			count: diapers.length,
			wet: diapers.length ? over((d) => d.wet) : null,
			dirty: diapers.length ? over((d) => d.dirty) : null,
			colors
		},
		growth: {
			inRange: growth.filter((e) => e.start >= from).map((e) => ({ t: e.start, ...e.data })),
			latestWeight: last ? { t: last.start, g: last.data.weightG! } : null,
			perWeekG: gain?.perWeekG ?? null,
			perWeekSince: gain?.since ?? null,
			birthWeightG: baby.birthWeightG ?? weights[0]?.data.weightG ?? null,
			latestLength: latestOf('lengthCm'),
			latestHead: latestOf('headCm')
		},
		temps: of('temp').map((e) => ({ t: e.start, celsius: e.data.celsius })),
		vitaminD: { days: days.filter((d) => d.vitaminD).length, times: vitamin },
		medicines,
		notes
	};
}

/** Weighings closer than this give no weekly gain: a few grams times seven says nothing. */
export const GAIN_MIN_DAYS = 3;

/**
 * Grams per week from the latest weighing and the latest one at least
 * GAIN_MIN_DAYS calendar days before it; null without such a pair (two weighings
 * on one day, at home and at the doctor's, are not a week's gain).
 */
export function weeklyGain(
	weights: { t: Ms; g: number }[]
): { perWeekG: number; since: Ms; gainG: number; days: number } | null {
	const sorted = weights.toSorted((a, b) => a.t - b.t);
	const last = sorted.at(-1);
	if (!last) return null;
	const prev = sorted.findLast(
		(w) => Math.round((startOfDay(last.t) - startOfDay(w.t)) / DAY) >= GAIN_MIN_DAYS
	);
	if (!prev) return null;
	return {
		perWeekG: ((last.g - prev.g) / ((last.t - prev.t) / DAY)) * 7,
		since: prev.t,
		// What the scale said, and over how many calendar days.
		gainG: last.g - prev.g,
		days: Math.round((startOfDay(last.t) - startOfDay(prev.t)) / DAY)
	};
}

/** From a week apart the gain is said per week; below it a rate would be made up. */
export const GAIN_RATE_FROM_DAYS = 7;

/**
 * "+180 g a week", or the change as it was measured when the weighings are
 * less than a week apart: 250 g lost in 4 days is not "−438 g a week".
 */
export function gainText(gain: NonNullable<ReturnType<typeof weeklyGain>>): string {
	return gain.days >= GAIN_RATE_FROM_DAYS
		? t.report.gainPerWeek(signedG(gain.perWeekG))
		: t.report.gainOverDays(signedG(gain.gainG), gain.days);
}

// ---- Formatting (shared by the page and the shared text) ----

const grams = numberFormatter();
const dmyFmt = dateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric' });
/** Rounded to `digits` already, so no more than these are shown. */
const decimals = new Map<number, ReturnType<typeof numberFormatter>>();
// Rounded with toFixed first: the formatter rounds an exact half the other way.
const oneDecimal = numberFormatter({
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
	useGrouping: false
});

/** "11/1" · "1. 11." */
export const dm = (ms: Ms) => shortDate(ms);
/** "11/1/2026" · "1. 11. 2026" */
export const dmy = (ms: Ms) => dmyFmt.format(ms);
/** "Mon 11/2" · "po 2. 11." */
export const dayShort = (ms: Ms) => `${weekdayShort(ms)} ${dm(ms)}`;
/** "11/2 14:05" · "2. 11. 14:05" */
export const stamp = (ms: Ms) => `${dm(ms)} ${time(ms)}`;
/** At most `digits` decimals, without trailing zeros: "8.3", "4" · "8,3". */
export const dec = (v: number, digits = 1) => {
	let f = decimals.get(digits);
	if (!f)
		decimals.set(
			digits,
			(f = numberFormatter({ maximumFractionDigits: digits, useGrouping: false }))
		);
	return f.format(Math.round(v * 10 ** digits) / 10 ** digits);
};
export const g = (v: number) => `${grams.format(Math.round(v))} g`;
export const signedG = (v: number) => `${v >= 0 ? '+' : '−'}${g(Math.abs(v))}`;
export const cm = (v: number) => `${dec(v)} cm`;
export const celsius = (v: number) => `${oneDecimal.format(Number(v.toFixed(1)))} °C`;
/** Sleep hours for the table, always one decimal: "14.5", "16.0" · "14,5". */
export const hours = (ms: number) => oneDecimal.format(Number((ms / HOUR).toFixed(1)));

/** "avg 8.3 (7–10)" · "Ø 8,3 (7 – 10)"; the range is left out when every day is the same. */
export function statText(s: Stat, f: (v: number) => string = (v) => dec(v)): string {
	return s.min === s.max
		? t.report.average(f(s.avg))
		: t.report.averageRange(f(s.avg), f(s.min), f(s.max));
}

export const rangeLabel = (r: Report) => `${dm(r.from)} – ${dmy(r.now)}`;

/** "7 days", "1 day": the days the report covers (fewer than asked for a young baby). */
export const daysText = (r: Report) => `${r.days.length} ${t.format.dayUnit(r.days.length)}`;

/** "5 of 14 days", or "none logged". */
export const vitaminDText = (r: Report) =>
	r.vitaminD.days ? t.report.vitaminDDays(r.vitaminD.days, r.days.length) : t.report.vitaminDNone;

export function basisLabel(r: Report): string {
	if (!r.basis) return t.report.basis.empty;
	const until = time(r.now);
	if (!r.days.some((d) => !d.partial && d.hasData)) return t.report.basis.onlyToday(until);
	return t.report.basis.averages(r.basis, until);
}

/** "3×, 180 ml in total" */
export const pumpText = (p: { count: number; ml: number }) => t.report.pump(p.count, p.ml);

/** "2× (10/27 09:00 2.5 ml, 10/28 07:10)" */
export const medicineText = (m: Report['medicines'][number]) =>
	`${m.times.length}× (${m.times.map((x) => (x.dose ? `${stamp(x.t)} ${x.dose}` : stamp(x.t))).join(', ')})`;

/** Plain-text version for sharing (messages, e-mail). */
export function reportText(r: Report, baby: BabyProfile): string {
	const x = t.report.text;
	const out: string[] = [];
	const line = (label: string, value: string) => out.push(`• ${label}: ${value}`);
	const none = (text: string) => out.push(`• ${text}`);
	const [y, m, d] = baby.birthDate.split('-').map(Number);
	const birth = new Date(y, m - 1, d).getTime();

	out.push(x.title(baby.name));
	out.push(x.born(dmy(birth), ageLabel(ageDays(baby.birthDate, r.now))));
	out.push(x.period(rangeLabel(r), daysText(r), `${dmy(r.now)} ${time(r.now)}`));
	out.push(basisLabel(r));

	out.push('', x.feedHeading);
	if (r.feed.perDay) line(x.feedsPerDay, statText(r.feed.perDay));
	if (r.feed.breastMsPerDay) line(x.breastPerDay, statText(r.feed.breastMsPerDay, duration));
	if (r.feed.bottleMlPerDay)
		line(
			x.bottlePerDay,
			statText(r.feed.bottleMlPerDay, (v) => `${Math.round(v)} ml`)
		);
	if (r.feed.pump) line(x.pump, pumpText(r.feed.pump));
	if (r.feed.avgGapMs !== null) line(x.avgGap, duration(r.feed.avgGapMs));
	if (r.feed.longestGap)
		line(
			x.longestGap,
			`${duration(r.feed.longestGap.ms)} (${stamp(r.feed.longestGap.from)} – ${time(r.feed.longestGap.to)})`
		);
	if (!r.feed.sessions) none(x.noEntries);

	out.push('', x.sleepHeading);
	if (r.sleep.perDay) {
		line(x.sleepPerDay, statText(r.sleep.perDay, duration));
		line(
			x.nightDay,
			t.report.average(`${duration(r.sleep.nightMs!)} / ${duration(r.sleep.dayMs!)}`)
		);
	}
	if (r.sleep.longest)
		line(
			x.longestSleep,
			x.longestSleepValue(
				duration(r.sleep.longest.ms),
				stamp(r.sleep.longest.start),
				r.sleep.longest.running
			)
		);
	if (!r.sleep.perDay && !r.sleep.longest) none(x.noEntries);

	out.push('', x.diaperHeading);
	if (r.diaper.wet && r.diaper.dirty) {
		line(x.wetPerDay, statText(r.diaper.wet));
		line(x.dirtyPerDay, statText(r.diaper.dirty));
	} else none(x.noEntries);
	if (r.diaper.colors.length)
		line(
			x.stoolColor,
			r.diaper.colors
				.map(
					(c) =>
						`${t.diaper.colors[c.color]} ${c.count}×${c.flagged ? ` (${c.times.map(stamp).join(', ')})` : ''}`
				)
				.join(', ')
		);

	out.push('', x.growthHeading);
	const gr = r.growth;
	if (gr.latestWeight) {
		line(x.latestWeight, `${g(gr.latestWeight.g)} (${dm(gr.latestWeight.t)})`);
		if (gr.perWeekG !== null && gr.perWeekSince !== null)
			line(x.gain, x.gainSince(signedG(gr.perWeekG), dm(gr.perWeekSince)));
	}
	if (gr.birthWeightG) line(x.birthWeight, g(gr.birthWeightG));
	if (gr.latestLength) line(x.length, `${cm(gr.latestLength.cm)} (${dm(gr.latestLength.t)})`);
	if (gr.latestHead) line(x.head, `${cm(gr.latestHead.cm)} (${dm(gr.latestHead.t)})`);
	for (const v of gr.inRange)
		line(
			x.measured(stamp(v.t)),
			[
				v.weightG && g(v.weightG),
				v.lengthCm && cm(v.lengthCm),
				v.headCm && t.events.head(cm(v.headCm))
			]
				.filter(Boolean)
				.join(', ')
		);
	if (!gr.latestWeight && !gr.latestLength && !gr.latestHead) none(x.noMeasurements);

	if (r.temps.length) {
		out.push('', x.tempHeading);
		for (const v of r.temps) out.push(`• ${stamp(v.t)}: ${celsius(v.celsius)}`);
	}

	out.push('', x.vitaminMedsHeading);
	line(t.types.vitaminD, vitaminDText(r));
	for (const med of r.medicines) line(med.name, medicineText(med));

	if (r.notes.length) {
		out.push('', x.notesHeading);
		for (const v of r.notes) out.push(`• ${stamp(v.t)} ${v.label}: ${v.text}`);
	}

	out.push('', x.daysHeading);
	for (const v of r.days)
		out.push(
			v.hasData
				? `${dayShort(v.day)}${v.partial ? ` (${t.format.today})` : ''}: ${v.feeds} | ${hours(v.sleepMs)} | ${v.wet} | ${v.dirty}`
				: `${dayShort(v.day)}: ${x.dayEmpty}`
		);

	out.push('', t.common.disclaimer);
	return out.join('\n');
}
