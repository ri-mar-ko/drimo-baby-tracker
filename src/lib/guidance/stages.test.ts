import { describe, expect, it } from 'vitest';
import {
	pastNewborn,
	reachedBirthWeight,
	recommendedGapMin,
	stageIndex,
	stageLines,
	stageOffer,
	stageStart,
	stages
} from './stages';
import { isoDate } from '../format';

const input = (
	ageDays: number,
	weightRegained = true,
	birthWeightG?: number,
	wakingReleased?: boolean
) => ({ ageDays, weightRegained, birthWeightG, wakingReleased });

/** The text of the lines, without their topics. */
const lines = (...args: Parameters<typeof stageLines>) => stageLines(...args).map((l) => l.text);

describe('stageIndex', () => {
	it('moves on by age once the weight is confirmed', () => {
		const at = (d: number) => stageIndex(input(d));
		expect([13, 14, 41, 42, 90, 91, 122, 123, 183, 184, 273, 274, 365, 366, 900].map(at)).toEqual([
			0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7
		]);
	});

	it('stays in the first stage until the weight is confirmed, at any age', () => {
		expect(stageIndex(input(21, false))).toBe(0);
		expect(stageIndex(input(200, false))).toBe(0);
	});

	it('does not move a low birth weight baby on by itself', () => {
		expect(pastNewborn(input(60, true, 2400))).toBe(false);
		expect(pastNewborn(input(60, true, 2500))).toBe(true);
	});

	it('moves a low birth weight baby on once the parents confirm the go-ahead', () => {
		expect(pastNewborn(input(60, true, 2400, true))).toBe(true);
		expect(pastNewborn(input(60, false, 2400, true))).toBe(false);
	});
});

describe('recommendedGapMin', () => {
	it('is 3 h in the first stage, then the typical longest gap for the age', () => {
		expect(recommendedGapMin(input(10))).toBe(180);
		expect(recommendedGapMin(input(21, false))).toBe(180);
		expect(recommendedGapMin(input(21))).toBe(180);
		expect(recommendedGapMin(input(45))).toBe(240);
		expect(recommendedGapMin(input(200))).toBe(300);
	});
});

describe('reachedBirthWeight', () => {
	it('needs both weights', () => {
		expect(reachedBirthWeight(3450, 3450)).toBe(true);
		expect(reachedBirthWeight(3450, 3380)).toBe(false);
		expect(reachedBirthWeight(undefined, 3380)).toBe(false);
		expect(reachedBirthWeight(3450, undefined)).toBe(false);
	});
});

describe('stageLines', () => {
	it('reads the second stage from the row after day 14', () => {
		expect(lines(1)[0]).toContain('2–3 h');
	});

	it('has text for every stage, and 4 h only as a suggestion in the first', () => {
		for (let i = 0; i < stages.length; i++) expect(lines(i).length).toBeGreaterThan(2);
		expect(lines(0).join(' ')).toContain('preber s pediatrom');
		expect(lines(0)[0]).toContain('3 h');
	});

	it('speaks of a girl as ju and a boy (or unset) as ho', () => {
		expect(lines(1, 'f')[1]).toContain('v noci ju podľa odporúčaní netreba budiť');
		expect(lines(1, 'm')[1]).toContain('v noci ho podľa odporúčaní netreba budiť');
		expect(lines(1)[1]).toContain('v noci ho');
	});
});

describe('stageOffer', () => {
	it('offers a looser limit only when the family is stricter', () => {
		expect(stageOffer(0)).toBeNull();
		expect(stageOffer(1)).toBe('day');
		expect(stageOffer(1, 'day')).toBeNull();
		expect(stageOffer(2, 'off')).toBeNull();
		expect(stageOffer(3)).toBeNull();
		expect(stageOffer(5, 'day')).toBe('off');
		expect(stageOffer(5, 'off')).toBeNull();
	});

	it('has news for every stage after the first', () => {
		for (const s of stages.slice(1)) expect(s.news.length).toBeGreaterThan(20);
	});
});

describe('stageStart', () => {
	it('counts calendar days across the clock change', () => {
		// Born 2026-10-05: the stages from day 42, 91 and 123 start after 25 October.
		expect(isoDate(stageStart('2026-10-05', 2))).toBe('2026-11-16');
		expect(isoDate(stageStart('2026-10-05', 3))).toBe('2027-01-04');
		expect(isoDate(stageStart('2026-10-05', 4))).toBe('2027-02-05');
		expect(new Date(stageStart('2026-10-05', 4)).getHours()).toBe(0);
	});
});
