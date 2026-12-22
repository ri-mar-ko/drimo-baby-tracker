import { describe, expect, it } from 'vitest';
import { mergeOrder, moveWithin } from './order';

const base = ['a', 'b', 'c', 'd'];

describe('mergeOrder', () => {
	it('is the default until something is saved', () => {
		expect(mergeOrder([], base)).toEqual(base);
	});

	it('keeps a saved order, without unknown ids and repeats', () => {
		expect(mergeOrder(['d', 'x', 'c', 'd', 'b', 'a'], base)).toEqual(['d', 'c', 'b', 'a']);
	});

	it('places an id the saved order does not know after its default neighbour', () => {
		expect(mergeOrder(['c', 'a'], base)).toEqual(['c', 'd', 'a', 'b']);
		expect(mergeOrder(['d', 'b'], base)).toEqual(['a', 'd', 'b', 'c']);
	});
});

describe('moveWithin', () => {
	it('reorders the ones on screen and leaves the rest in place', () => {
		// b is not on screen (nothing to show today); a, c, d were dragged
		expect(moveWithin(base, ['d', 'a', 'c'])).toEqual(['d', 'b', 'a', 'c']);
		expect(moveWithin(base, ['b', 'a'])).toEqual(['b', 'a', 'c', 'd']);
	});

	it('ignores ids it does not know', () => {
		expect(moveWithin(base, ['x', 'b', 'a'])).toEqual(['b', 'a', 'c', 'd']);
	});
});
