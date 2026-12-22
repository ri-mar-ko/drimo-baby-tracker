// The Growth Overview under its hero (growthDetail.ts): the story of one
// measure and what a WHO percentile says. Amounts come formatted ("+260 g").
import type { Sex } from '../../types';
import { pluralEn } from '../grammar';

const ordinalRules = new Intl.PluralRules('en-US', { type: 'ordinal' });
const suffix = { one: 'st', two: 'nd', few: 'rd', other: 'th' } as Record<string, string>;
/** "1st", "22nd", "47th". */
const ordinal = (n: number) => `${n}${suffix[ordinalRules.select(n)] ?? 'th'}`;
const children = (sex: Sex) => (sex === 'm' ? 'boys' : 'girls');
const days = (n: number) => `${n} ${pluralEn(n, 'day', 'days')}`;

export const growthDetail = {
	measures: {
		weight: { label: 'Weight', title: 'Weight', tile: 'Weight' },
		length: { label: 'Length', title: 'Length', tile: 'Length' },
		head: { label: 'Head', title: 'Head circumference', tile: 'Head' }
	},
	/** A percentile as a place, with the tails: "<1st", "47th", ">99th". */
	rank: (r: number) => (r < 1 ? '<1st' : r > 99 ? '>99th' : ordinal(r)),
	whoPercentile: 'WHO percentile',
	/** The percentile in a few words, for a tile (guidance/who.ts): `r` is rounded. */
	percentileShort: (r: number) =>
		r < 1
			? 'below 1st percentile'
			: r > 99
				? 'above 99th percentile'
				: `≈ ${ordinal(r)} percentile`,
	inDays: (n: number) => `in ${days(n)}`,
	sinceBirth: 'since birth',
	sinceFirst: 'since first weigh-in',
	perWeek: (amount: string) => `That’s about ${amount} a week.`,
	whoMedian: (amount: string) => `The WHO median curve rises about ${amount} over the same time.`,
	/** `day` counted from 1, the birth day being day 1. */
	lowest: (amount: string, day: number, pct: string) =>
		`Lowest weight ${amount} (day ${day}), ${pct}% below birth weight.`,
	/** Slovak picks "dobehol"/"dobehla" by `sex`; English does not need it. */
	regained: ((day: number) => `Regained birth weight by day ${day} at the latest.`) as (
		day: number,
		sex: Sex | undefined
	) => string,
	title: 'Since last measurement',
	notMeasured: 'not measured yet',
	change: (amount: string, n: number) => `${amount} in ${days(n)}`,
	/** What a percentile says: below 1, above 99, or in between. */
	percentile: {
		weight: {
			below: (sex: Sex) => `Out of 100 ${children(sex)} the same age, fewer than one weighs less.`,
			above: (sex: Sex) => `Out of 100 ${children(sex)} the same age, fewer than one weighs more.`,
			within: (sex: Sex, r: number) =>
				`${ordinal(r)} percentile: out of 100 ${children(sex)} the same age, about ${r} ${pluralEn(r, 'weighs', 'weigh')} less and ${100 - r} more.`
		},
		length: {
			below: (sex: Sex) => `Out of 100 ${children(sex)} the same age, fewer than one is shorter.`,
			above: (sex: Sex) => `Out of 100 ${children(sex)} the same age, fewer than one is longer.`,
			within: (sex: Sex, r: number) =>
				`${ordinal(r)} percentile: out of 100 ${children(sex)} the same age, about ${r} ${pluralEn(r, 'is', 'are')} shorter and ${100 - r} longer.`
		},
		head: {
			below: (sex: Sex) =>
				`Out of 100 ${children(sex)} the same age, fewer than one has a smaller head circumference.`,
			above: (sex: Sex) =>
				`Out of 100 ${children(sex)} the same age, fewer than one has a larger head circumference.`,
			within: (sex: Sex, r: number) =>
				`${ordinal(r)} percentile: out of 100 ${children(sex)} the same age, about ${r} ${pluralEn(r, 'has', 'have')} a smaller head circumference and ${100 - r} a larger one.`
		},
		notAGrade:
			'It is not a grade. Healthy children can be at the 5th percentile or at the 90th; what matters is that a child keeps to their own curve and doesn’t jump between bands.',
		age: 'Age counts from birth; for a baby born early, the corrected age applies. The curves are from the WHO and are a guide; the pediatrician assesses growth.'
	}
};
