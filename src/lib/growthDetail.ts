// The Growth Overview under its hero: one card with the story of the chosen measure
// (what changed since the measurement before, where that sits on the WHO
// curves) and tiles for the other two. Pure. The only outside numbers are the
// WHO tables in guidance/who.ts; nothing here says whether a gain is enough.
import { numberFormatter, t } from './i18n';
import type { Fact, Story } from './dayDetail';
import type { Tile } from './focusStats';
import { DAY, shortDate, startOfDay } from './format';
import { curve, percentile, percentileText, type Sex } from './guidance/who';
import type { EventOf, Ms } from './types';

export type Measure = 'weight' | 'length' | 'head';
/** `g` is grams for weight and centimetres for length and head. */
export interface Point {
	t: Ms;
	g: number;
}

const FIELD = { weight: 'weightG', length: 'lengthCm', head: 'headCm' } as const;
/** A measure with its words read in the current language. */
const measure = (value: Measure) => ({
	value,
	get label() {
		return t.growthDetail.measures[value].label;
	},
	get title() {
		return t.growthDetail.measures[value].title;
	}
});
export const MEASURES: { value: Measure; label: string; title: string }[] = [
	measure('weight'),
	measure('length'),
	measure('head')
];

const grams = numberFormatter();
const oneDecimal = numberFormatter({ maximumFractionDigits: 1, useGrouping: false });
/** To one decimal: "55,5" / "55.5". */
const comma = (v: number) => oneDecimal.format(Math.round(v * 10) / 10);
/** "3 720 g" / "55,5 cm". */
export const amount = (kind: Measure, v: number) =>
	kind === 'weight' ? `${grams.format(Math.round(v))} g` : `${comma(v)} cm`;
/** "+260 g" / "−0,5 cm". */
export const signed = (kind: Measure, v: number) =>
	`${v >= 0 ? '+' : '−'}${amount(kind, Math.abs(v))}`;
const calendarDays = (a: Ms, b: Ms) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);

/** The measurements of one kind, oldest first. */
export function pointsOf(entries: EventOf<'growth'>[], kind: Measure): Point[] {
	return entries
		.flatMap((e) => {
			const v = e.data[FIELD[kind]];
			return v ? [{ t: e.start, g: v }] : [];
		})
		.sort((a, b) => a.t - b.t);
}

/**
 * Weighings closer than three days say nothing about a gain (at home and at the
 * doctor's on one day), as in the report; length and head need only another day.
 */
const MIN_DAYS: Record<Measure, number> = { weight: 3, length: 1, head: 1 };

/** The latest measurement and the latest one far enough before it. */
export function lastPair(kind: Measure, points: Point[]) {
	const last = points.at(-1);
	if (!last) return null;
	const prev = points.findLast((p) => calendarDays(p.t, last.t) >= MIN_DAYS[kind]);
	return prev ? { prev, last, days: calendarDays(prev.t, last.t) } : null;
}

interface Who {
	sex: Sex | undefined;
	/** Midnight of the birth date. */
	birth: Ms;
}
/** Whole days of age, as WHO counts them: the hour of the measuring must not move it. */
const ageAt = (w: Who, t: Ms) => calendarDays(w.birth, t);
export const pctOf = (w: Who, kind: Measure, p: Point) =>
	w.sex ? percentile(w.sex, kind, ageAt(w, p.t), p.g) : null;
/** "47th" ("47." in Slovak) with the tails as "<1st" and ">99th". */
const rank = (p: number) => t.growthDetail.rank(Math.round(p));

export interface GrowthInput extends Who {
	kind: Measure;
	points: Point[];
	/** Weight only: the birth weight from the profile, if it is there. */
	birthWeightG?: number;
	/** Today's age in days: the first weeks' weight loss is said only while it matters. */
	ageDays: number;
}

/** While the baby is this young, the first days' loss and regain are worth a line. */
const EARLY_DAYS = 42;

/**
 * "Since last measurement": the change with its real span, the percentile then
 * and now, for weight also the gain since birth. Null with one measurement.
 */
export function growthStory(i: GrowthInput): Story | null {
	const pair = lastPair(i.kind, i.points);
	if (!pair) return null;
	const { prev, last } = pair;
	const words = t.growthDetail;
	const diff = last.g - prev.g;
	const band: Fact[] = [];
	const [p0, p1] = [pctOf(i, i.kind, prev), pctOf(i, i.kind, last)];
	if (p0 !== null && p1 !== null)
		band.push({ label: words.whoPercentile, value: `${rank(p0)} → ${rank(p1)}` });
	band.push({ label: words.inDays(pair.days), value: signed(i.kind, diff) });
	// Since birth: the profile's birth weight, or the first weighing without it.
	const first =
		i.kind !== 'weight'
			? null
			: i.birthWeightG
				? { t: i.birth, g: i.birthWeightG, born: true }
				: { ...i.points[0], born: false };
	if (first && first.t < prev.t)
		band.push({
			label: first.born ? words.sinceBirth : words.sinceFirst,
			value: signed('weight', last.g - first.g)
		});

	const lines: string[] = [];
	// A weekly rate only from weighings more than a week apart: below that it would be made up.
	if (i.kind === 'weight' && pair.days > 7)
		lines.push(words.perWeek(signed('weight', (diff / pair.days) * 7)));
	if (i.sex) {
		const [a, b] = [
			curve(i.sex, i.kind, 50, ageAt(i, prev.t)),
			curve(i.sex, i.kind, 50, ageAt(i, last.t))
		];
		if (a !== null && b !== null) {
			const typical = i.kind === 'weight' ? Math.round((b - a) / 10) * 10 : b - a;
			lines.push(words.whoMedian(amount(i.kind, typical)));
		}
	}
	if (i.kind === 'weight' && i.birthWeightG && i.ageDays <= EARLY_DAYS) {
		const bw = i.birthWeightG;
		const early = i.points.filter((p) => ageAt(i, p.t) <= 14);
		const low = early.reduce<Point | null>((m, p) => (!m || p.g < m.g ? p : m), null);
		if (low && low.g < bw) {
			lines.push(
				words.lowest(amount('weight', low.g), ageAt(i, low.t) + 1, comma(((bw - low.g) / bw) * 100))
			);
			const back = i.points.find((p) => p.t > low.t && p.g >= bw);
			if (back) lines.push(words.regained(ageAt(i, back.t) + 1, i.sex));
		}
	}
	return {
		title: words.title,
		hint: `${shortDate(prev.t)} → ${shortDate(last.t)}`,
		band,
		lines
	};
}

/** A tile for one measure: the latest value with its date, the percentile, the change. */
export function growthTile(i: Who & { kind: Measure; points: Point[] }): Tile {
	const title = t.growthDetail.measures[i.kind].tile;
	const last = i.points.at(-1);
	if (!last) return { label: title, value: '—', sub: t.growthDetail.notMeasured };
	const p = pctOf(i, i.kind, last);
	const pair = lastPair(i.kind, i.points);
	return {
		label: `${title} · ${shortDate(last.t)}`,
		value: amount(i.kind, last.g),
		sub: p === null ? '' : percentileText(p),
		delta: pair
			? t.growthDetail.change(signed(i.kind, pair.last.g - pair.prev.g), pair.days)
			: undefined
	};
}

/**
 * What a percentile says, in plain words and with the number on the screen:
 * how many of a hundred children of the same age and sex have less, and that
 * it is a place on the chart, not a mark.
 */
export function percentileExplained(kind: Measure, sex: Sex, p: number): string[] {
	const r = Math.round(p);
	const words = t.growthDetail.percentile;
	const text = words[kind];
	return [
		r < 1 ? text.below(sex) : r > 99 ? text.above(sex) : text.within(sex, r),
		words.notAGrade,
		words.age
	];
}
