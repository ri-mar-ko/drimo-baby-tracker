import { describe, expect, it } from 'vitest';
import { DAY } from '#lib/format.ts';
import { dayTick } from './dayTick';

const first = new Date(2026, 11, 1).getTime();
const labels = (n: number, todayIndex: number) =>
	Array.from({ length: n }, (_, i) => dayTick(first + i * DAY, i, n, todayIndex));

describe('dayTick', () => {
	it('names every day of a week, and today', () => {
		const week = labels(7, 5);
		expect(week[5]).toBe('dnes');
		expect(week.filter(Boolean)).toHaveLength(7);
	});

	it('numbers every fifth day of a month', () => {
		expect(labels(31, -1).filter(Boolean)).toEqual(['1', '6', '11', '16', '21', '26', '31']);
	});

	it('leaves out the number that would run into today', () => {
		// today is the 19th: the 21st is two days away, the 16th three
		expect(labels(31, 18).filter(Boolean)).toEqual(['1', '6', '11', '16', 'dnes', '26', '31']);
		// today on a numbered day takes its place
		expect(labels(31, 20).filter(Boolean)).toEqual(['1', '6', '11', '16', 'dnes', '26', '31']);
	});

	it('numbers every second day of two weeks, not the ones beside today', () => {
		expect(labels(14, 5).filter(Boolean)).toEqual(['1', '3', 'dnes', '9', '11', '13']);
	});
});
