// Age-based reference data. This is general guidance, NOT medical advice.
// Sources are noted per table; the research behind them is in docs/research.
import { t, type Dictionary } from '../i18n';

export interface Band<T> {
	/** Inclusive upper bound in days. */
	maxDays: number;
	value: T;
}

export function lookup<T>(bands: Band<T>[], ageDays: number): T {
	return (bands.find((b) => ageDays <= b.maxDays) ?? bands[bands.length - 1]).value;
}

/**
 * Typical breastfed feed interval in minutes, start to start.
 * AAP / HealthyChildren.org, CDC "How much and how often to breastfeed":
 * every 2-4 h to 6 months, then "follow your baby's cues". The last row has
 * no primary source; it is a rough guide.
 */
export const breastIntervalMin: Band<[number, number]>[] = [
	{ maxDays: 14, value: [60, 180] },
	{ maxDays: 28, value: [120, 180] },
	{ maxDays: 61, value: [120, 240] },
	{ maxDays: 122, value: [120, 240] },
	{ maxDays: 183, value: [120, 240] },
	{ maxDays: 9999, value: [180, 300] }
];

/**
 * Hard ceiling on the gap between feeds while birth weight is not yet regained
 * or the baby is under 14 days old. 3 h is the most cautious cited figure (La
 * Leche League International: no less than every three hours at night); Mayo
 * Clinic, UCLA Health and the AAP handout say 4 h. Mayo Clinic: wait for the
 * baby to wake once birth weight is regained.
 */
export const NEWBORN_MAX_GAP_MIN = 180;

/**
 * Typical infant sleep-cycle length in minutes. Term newborns ~50-60 (range
 * 30-70; Grigg-Damberger 2016, JCSM), ~60 by 1-3 months, lengthening only
 * ~5-10 min by 12 months (Hammad et al. 2026, Sleep; Jenni et al. 2004).
 * Between-baby variation is larger than the age effect, so suggestions are
 * shown as a window, not an exact time.
 */
export const sleepCycleMin: Band<number>[] = [
	{ maxDays: 91, value: 55 },
	{ maxDays: 274, value: 60 },
	{ maxDays: 9999, value: 65 }
];

/**
 * Wake windows in minutes. Popular consensus (Huckleberry, Sleep Foundation),
 * not evidence-based. Show only as a faint "typical" hint.
 */
export const wakeWindowMin: Band<[number, number]>[] = [
	{ maxDays: 28, value: [30, 60] },
	{ maxDays: 84, value: [45, 105] },
	{ maxDays: 122, value: [60, 150] },
	{ maxDays: 213, value: [120, 180] },
	{ maxDays: 304, value: [150, 210] },
	{ maxDays: 9999, value: [180, 240] }
];

/** Diaper minimums are a first-year thing. */
export const DIAPER_TARGETS_UNTIL_DAYS = 366;

/**
 * Minimum diapers per day by day of life (day 1 = birth day).
 * AAP, NHS "Signs your baby is getting enough milk", CUH NHS. Dirty: NHS and
 * LLLI say at least 2 a day in the first weeks; the AAP asks for more (4 by
 * day 4), so this is the lower of the cited minimums.
 */
export function diaperTargets(dayOfLife: number): { wet: number; dirty: number } {
	// After the first year nobody counts nappies: no minimum, no alert.
	if (dayOfLife > DIAPER_TARGETS_UNTIL_DAYS) return { wet: 0, dirty: 0 };
	if (dayOfLife <= 1) return { wet: 1, dirty: 1 };
	if (dayOfLife === 2) return { wet: 2, dirty: 1 };
	if (dayOfLife === 3) return { wet: 3, dirty: 2 };
	if (dayOfLife === 4) return { wet: 4, dirty: 2 };
	if (dayOfLife === 5) return { wet: 5, dirty: 2 };
	// Breastfed stool frequency can drop a lot after ~6 weeks.
	if (dayOfLife > 42) return { wet: 6, dirty: 0 };
	return { wet: 6, dirty: 2 };
}

/** "at least 6 wet, 2 dirty a day"; null once there is no minimum. */
export function diaperMinText(dayOfLife: number): string | null {
	const { wet, dirty } = diaperTargets(dayOfLife);
	if (!wet) return null;
	return t.tables.diaperMin(wet, dirty);
}

/** A row of tummyGuide; the hint is read in the current language. */
const tummy = (min: number, hint: keyof Dictionary['tables']['tummyHint'], presets: number[]) => ({
	min,
	get hint() {
		return t.tables.tummyHint[hint];
	},
	/** The hint names the day's total itself ("~30 min total, in short sessions"). */
	hintHasTotal: hint === 'later',
	presets
});

/**
 * Daily tummy-time target (total minutes) and how to get there, by age.
 * NHS: start with 1-2 minutes; AAP: a few minutes 2-3 times a day, building
 * to ~15-30 min/day by ~7 weeks (as cited by Texas DSHS, CHOA). Always awake
 * and supervised.
 */
export const tummyGuide: Band<{
	min: number;
	hint: string;
	hintHasTotal: boolean;
	presets: number[];
}>[] = [
	{ maxDays: 14, value: tummy(3, 'upTo2Weeks', [1, 2, 3, 5]) },
	{ maxDays: 28, value: tummy(10, 'upTo4Weeks', [2, 3, 5, 10]) },
	{ maxDays: 49, value: tummy(15, 'upTo7Weeks', [3, 5, 10, 15]) },
	{ maxDays: 9999, value: tummy(30, 'later', [5, 10, 15, 20]) }
];

/** Daily tummy-time target in minutes (see tummyGuide). */
export const tummyTargetMin: Band<number>[] = tummyGuide.map((b) => ({
	maxDays: b.maxDays,
	value: b.value.min
}));

/**
 * Typical feeds per 24 h (breastfed). CHOP breastfeeding diary: 8-12 in the
 * first weeks. To 6 months: CDC "every 2 to 4 hours", so 6-12; LLLI: about 8,
 * range 4-13. After that no source gives a number (NHS: about 4 milk feeds
 * next to meals from 7 months).
 */
export const feedsPerDay: Band<[number, number]>[] = [
	{ maxDays: 30, value: [8, 12] },
	{ maxDays: 183, value: [6, 12] },
	{ maxDays: 9999, value: [4, 6] }
];

/**
 * Typical bottles per 24 h for formula-fed babies. CDC: 8-12 in the first days;
 * UK NHS-trust table (First Steps Nutrition 2021): 6-7 from 2 weeks, 5-6 at 2-3
 * months, 5 at 3-5 months; AAP: 4-5 at about 6 months; UK table: 4, then 3,
 * between 7 and 12 months.
 */
export const formulaFeedsPerDay: Band<[number, number]>[] = [
	{ maxDays: 14, value: [8, 12] },
	{ maxDays: 60, value: [6, 7] },
	{ maxDays: 91, value: [5, 6] },
	{ maxDays: 183, value: [4, 5] },
	{ maxDays: 9999, value: [3, 4] }
];

/**
 * Typical gap between bottles in minutes. CDC: every 2-3 h at first, then every
 * 3-4 h (AAP: about every 3 to 4 hours by the end of the first month).
 */
export const formulaIntervalMin: Band<[number, number]>[] = [
	{ maxDays: 14, value: [120, 180] },
	{ maxDays: 9999, value: [180, 240] }
];

/** AAP: about 32 oz (960 ml) of formula in 24 h is the most a baby needs. */
export const FORMULA_MAX_ML = 960;

/**
 * Rough formula per day by weight, as information and never a goal: 150 ml/kg
 * from day 5 to 3 months, 120 ml/kg from 3 to 6 months (Better Health Victoria,
 * UK table). Null outside those ages, where the sources give no per-kg figure.
 */
export function formulaPerDayMl(ageDays: number, weightG: number): number | null {
	if (ageDays < 5 || ageDays > 183) return null;
	const perKg = ageDays <= 91 ? 150 : 120;
	return Math.min(FORMULA_MAX_ML, Math.round(((weightG / 1000) * perKg) / 10) * 10);
}

type Feeding = 'breast' | 'formula' | 'mixed';
/** Feeds per day for how the family feeds; mixed feeding follows the breast table. */
export const feedsPerDayFor = (feeding: Feeding | undefined, ageDays: number) =>
	lookup(feeding === 'formula' ? formulaFeedsPerDay : feedsPerDay, ageDays);
/** Typical gap between feeds for how the family feeds. */
export const feedIntervalFor = (feeding: Feeding | undefined, ageDays: number) =>
	lookup(feeding === 'formula' ? formulaIntervalMin : breastIntervalMin, ageDays);

/**
 * Total sleep per 24 h in hours. Under 4 months NSF 14-17 h, a common range
 * and not a recommendation (AASM makes none there); AASM/AAP 12-16 h for
 * 4-12 months and 11-14 h for 1-2 years.
 */
export const sleepPerDayH: Band<[number, number]>[] = [
	{ maxDays: 121, value: [14, 17] },
	{ maxDays: 365, value: [12, 16] },
	{ maxDays: 9999, value: [11, 14] }
];

/**
 * A feed started within this many minutes of the start of a feeding session
 * is a top-up (after burping, a short wake, dozing off) and belongs to that
 * session: the feed limit counts from the session start and stats count it
 * once. Intervals run start to start (HealthyChildren.org / AAP).
 */
export const TOP_UP_WITHIN_MIN = 60;
