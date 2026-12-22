// The plan from birth to 2 years. Age sets the numbers (tables.ts); weight only
// decides when the first stage ends: no source gives a kg-to-hours rule, the
// milestone is being back at birth weight and gaining (Mayo Clinic). A new stage
// is always announced and the parents' own limits never change by themselves.
import { addDays } from '../format';
import { t, type Dictionary } from '../i18n';
import type { FeedLimit, FeedingType, Sex } from '../types';
import {
	NEWBORN_MAX_GAP_MIN,
	breastIntervalMin,
	feedIntervalFor,
	feedsPerDayFor,
	lookup,
	sleepCycleMin,
	sleepPerDayH,
	wakeWindowMin
} from './tables';

/** WHO: low birth weight. The app keeps the limit and points to the pediatrician. */
export const LOW_BIRTH_WEIGHT_G = 2500;

export interface StageInput {
	ageDays: number;
	/** Confirmed by a parent; see {@link reachedBirthWeight}. */
	weightRegained: boolean;
	birthWeightG?: number;
	/** Low birth weight: the parents confirmed the pediatrician's go-ahead. */
	wakingReleased?: boolean;
}

export interface Stage {
	/** First day of life (0 = birth day) of the stage. */
	from: number;
	name: string;
	range: string;
	/** What's new, said once in the notice on Home. */
	news: string;
	/**
	 * A feed-limit mode this stage suggests. Offered in the notice only when the
	 * family's limit is stricter; it changes on a tap, never by itself.
	 */
	offer?: Exclude<FeedLimit, 'all'>;
}

/** A stage whose words are read in the current language. */
function stage(
	from: number,
	key: keyof Dictionary['stages']['stage'],
	offer?: Stage['offer']
): Stage {
	return {
		from,
		get name() {
			return t.stages.stage[key].name;
		},
		get range() {
			return t.stages.stage[key].range;
		},
		get news() {
			return t.stages.stage[key].news;
		},
		...(offer ? { offer } : {})
	};
}

// Boundaries follow where the guidance changes (docs/age-plan.md).
export const stages: readonly Stage[] = [
	stage(0, 'newborn'),
	stage(14, 'regained', 'day'),
	stage(42, 'firstStretches', 'day'),
	stage(91, 'sleepMatures'),
	stage(123, 'dailyRhythm'),
	stage(184, 'solids', 'off'),
	stage(274, 'mealsNaps', 'off'),
	stage(366, 'toddler', 'off')
];

const strictness: Record<FeedLimit, number> = { all: 0, day: 1, off: 2 };

/** The mode to offer at this stage, or null when the family's limit is already as loose. */
export function stageOffer(index: number, feedLimit: FeedLimit = 'all'): Stage['offer'] | null {
	const offer = stages[index].offer;
	return offer && strictness[feedLimit] < strictness[offer] ? offer : null;
}

export const isLowBirthWeight = (g?: number) => !!g && g < LOW_BIRTH_WEIGHT_G;

/**
 * Past the first stage: at least 14 days old and weight confirmed. A baby who
 * was low at birth also needs the pediatrician's go-ahead, confirmed by a parent.
 */
export function pastNewborn(i: StageInput): boolean {
	return (
		i.weightRegained && i.ageDays >= 14 && (!isLowBirthWeight(i.birthWeightG) || !!i.wakingReleased)
	);
}

export function reachedBirthWeight(birthG?: number, lastG?: number): boolean {
	return !!birthG && !!lastG && lastG >= birthG;
}

/** Index into {@link stages}. */
export function stageIndex(i: StageInput): number {
	if (!pastNewborn(i)) return 0;
	return stages.findLastIndex((s) => i.ageDays >= s.from);
}

/** Longest gap we point to, in minutes from the start of the last feed. */
export function recommendedGapMin(i: StageInput): number {
	return pastNewborn(i) ? lookup(breastIntervalMin, i.ageDays)[1] : NEWBORN_MAX_GAP_MIN;
}

const hours = (a: number, b: number) => `${a / 60}–${b / 60} h`;

/** What a line of the plan is about; the icon in front of it. */
export type StageTopic =
	'feed' | 'sleep' | 'awake' | 'meals' | 'tip' | 'swaddle' | 'solids' | 'cycle';
export interface StageLine {
	topic: StageTopic;
	text: string;
}

/** Lines of one stage in the plan; `sex` picks the gendered words. */
export function stageLines(index: number, sex?: Sex, feeding?: FeedingType): StageLine[] {
	// Stage 2 opens on day 14, the inclusive edge of the tables' first row.
	const day = index === 1 ? 15 : stages[index].from;
	const [iA, iB] = feedIntervalFor(feeding, day);
	const [fA, fB] = feedsPerDayFor(feeding, day);
	const [sA, sB] = lookup(sleepPerDayH, day);
	const [wA, wB] = lookup(wakeWindowMin, day);
	const l = t.stages.lines;
	// AASM, endorsed by the AAP: 11-14 h a day from 1 to 2 years.
	const line = (topic: StageTopic, text: string): StageLine => ({ topic, text });
	if (index === stages.length - 1)
		return [
			line('meals', l.toddlerMeals),
			line('sleep', l.toddlerSleep),
			line('awake', l.toddlerAwake(hours(wA, wB)))
		];
	return [
		line('feed', index === 0 ? l.newbornFeeds(fA, fB) : l.feeds(fA, fB, hours(iA, iB))),
		line('sleep', index === 0 ? l.newbornSleep(sA, sB) : l.sleep({ from: sA, to: sB, sex })),
		...(index === 0 ? [line('tip', l.mayo)] : []),
		...(index === 2 ? [line('swaddle', l.swaddle)] : []),
		...(index === 5 ? [line('solids', l.solids)] : []),
		line('cycle', l.cycle(lookup(sleepCycleMin, day), wA, wB))
	];
}

/** The day a stage starts, from the birth date (calendar days, so a clock change can't move it). */
export function stageStart(birthDate: string, index: number): number {
	const [y, m, d] = birthDate.split('-').map(Number);
	return addDays(new Date(y, m - 1, d).getTime(), stages[index].from);
}
