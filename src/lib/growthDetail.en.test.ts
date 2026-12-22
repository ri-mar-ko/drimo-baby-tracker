// The Growth Overview in English. The Slovak side is in growthDetail.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addDays, atTime, startOfDay } from './format';
import {
	MEASURES,
	amount,
	growthStory,
	growthTile,
	percentileExplained,
	pointsOf,
	signed
} from './growthDetail';
import { curve } from './guidance/who';
import { setLang } from './i18n';
import type { EventOf } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

// Born 2 November 2026, well clear of a clock change.
const birth = startOfDay(new Date(2026, 10, 2, 12).getTime());
const at = (day: number, h = 9) => atTime(addDays(birth, day), h, 0);
let n = 0;
const growth = (
	t: number,
	data: { weightG?: number; lengthCm?: number; headCm?: number }
): EventOf<'growth'> => ({
	id: `g${n++}`,
	type: 'growth',
	start: t,
	end: t,
	data,
	createdBy: 'u',
	createdAt: t,
	updatedAt: t
});
const input = (entries: EventOf<'growth'>[], extra = {}) => ({
	sex: 'f' as const,
	birth,
	kind: 'weight' as const,
	points: pointsOf(entries, 'weight'),
	birthWeightG: 3500,
	ageDays: 60,
	...extra
});

describe('in English', () => {
	it('names the measures and writes amounts with a decimal point', () => {
		expect(MEASURES.map((m) => [m.label, m.title])).toEqual([
			['Weight', 'Weight'],
			['Length', 'Length'],
			['Head', 'Head circumference']
		]);
		expect(amount('weight', 3720)).toBe('3,720 g');
		expect(amount('length', 55.54)).toBe('55.5 cm');
		expect(signed('length', -0.5)).toBe('−0.5 cm');
	});

	it('tells the story of the last two weighings', () => {
		const entries = [growth(at(30), { weightG: 4500 }), growth(at(44), { weightG: 5000 })];
		const story = growthStory(input(entries))!;
		expect(story.title).toBe('Since last measurement');
		expect(story.hint).toBe('12/2 → 12/16');
		expect(story.band.map((b) => b.label)).toEqual(['WHO percentile', 'in 14 days', 'since birth']);
		expect(story.band[0].value).toMatch(
			/^(<1st|>99th|\d+(st|nd|rd|th)) → (<1st|>99th|\d+(st|nd|rd|th))$/
		);
		expect(story.lines[0]).toBe('That’s about +250 g a week.');
		const typical =
			Math.round((curve('f', 'weight', 50, 44)! - curve('f', 'weight', 50, 30)!) / 10) * 10;
		expect(story.lines[1]).toBe(
			`The WHO median curve rises about ${amount('weight', typical)} over the same time.`
		);
		// without the birth weight the first weighing stands in
		const first = [growth(at(10), { weightG: 3400 }), ...entries];
		expect(growthStory(input(first, { birthWeightG: undefined }))!.band[2].label).toBe(
			'since first weigh-in'
		);
	});

	it('the first days, with the day counted from 1 and no gendered verb', () => {
		const entries = [
			growth(at(3), { weightG: 3250 }),
			growth(at(8), { weightG: 3400 }),
			growth(at(12), { weightG: 3550 })
		];
		const story = growthStory(input(entries, { ageDays: 13 }))!;
		expect(story.lines).toContain('Lowest weight 3,250 g (day 4), 7.1% below birth weight.');
		expect(story.lines).toContain('Regained birth weight by day 13 at the latest.');
	});

	it('a tile, and one day or more', () => {
		const entries = [growth(at(30), { headCm: 37 }), growth(at(60), { headCm: 39.5 })];
		const tile = growthTile({ sex: 'm', birth, kind: 'head', points: pointsOf(entries, 'head') });
		expect(tile.label).toBe('Head · 1/1');
		expect(tile.value).toBe('39.5 cm');
		expect(tile.delta).toBe('+2.5 cm in 30 days');
		const day = [growth(at(29), { lengthCm: 54 }), growth(at(30), { lengthCm: 54.5 })];
		expect(
			growthTile({ sex: 'm', birth, kind: 'length', points: pointsOf(day, 'length') }).delta
		).toBe('+0.5 cm in 1 day');
		expect(growthTile({ sex: 'm', birth, kind: 'length', points: [] })).toEqual({
			label: 'Length',
			value: '—',
			sub: 'not measured yet'
		});
	});

	it('explains a percentile for each measure, the tails and the ordinals', () => {
		expect(percentileExplained('weight', 'm', 35.2)[0]).toBe(
			'35th percentile: out of 100 boys the same age, about 35 weigh less and 65 more.'
		);
		expect(percentileExplained('weight', 'f', 1)[0]).toBe(
			'1st percentile: out of 100 girls the same age, about 1 weighs less and 99 more.'
		);
		expect(percentileExplained('length', 'f', 62)[0]).toBe(
			'62nd percentile: out of 100 girls the same age, about 62 are shorter and 38 longer.'
		);
		expect(percentileExplained('head', 'm', 23)[0]).toBe(
			'23rd percentile: out of 100 boys the same age, about 23 have a smaller head circumference and 77 a larger one.'
		);
		expect(percentileExplained('head', 'm', 0.2)[0]).toBe(
			'Out of 100 boys the same age, fewer than one has a smaller head circumference.'
		);
		expect(percentileExplained('weight', 'f', 99.7)[0]).toBe(
			'Out of 100 girls the same age, fewer than one weighs more.'
		);
		expect(percentileExplained('length', 'm', 0.4)[0]).toBe(
			'Out of 100 boys the same age, fewer than one is shorter.'
		);
		const [, grade, age] = percentileExplained('weight', 'm', 50);
		expect(grade).toMatch(/^It is not a grade\./);
		expect(age).toMatch(/the pediatrician assesses growth\.$/);
	});
});
