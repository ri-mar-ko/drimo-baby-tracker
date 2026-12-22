import { beforeEach, describe, expect, it } from 'vitest';

// Node has no localStorage: a small stand-in, in place before the module reads it.
const kept = new Map<string, string>();
globalThis.localStorage = {
	getItem: (k: string) => kept.get(k) ?? null,
	setItem: (k: string, v: string) => void kept.set(k, v),
	removeItem: (k: string) => void kept.delete(k),
	clear: () => kept.clear()
} as Storage;
const { detailLayout } = await import('./detailLayout.svelte');

describe('detailLayout', () => {
	beforeEach(() => {
		detailLayout.reset('feed', 'day');
		detailLayout.reset('feed', 'week');
	});

	it('keeps the default order until a card is moved', () => {
		expect(detailLayout.order('feed', 'day')).toEqual([
			'hero',
			'now',
			'story',
			'night',
			'tiles',
			'colors'
		]);
		expect(detailLayout.order('feed', 'week').slice(0, 3)).toEqual(['hero', 'chart', 'usually']);
		expect(detailLayout.changed('feed', 'day')).toBe(false);
	});

	it('moves the cards on screen and leaves the others where they were', () => {
		// the feeding day shows no night card and no stool colours
		detailLayout.move('feed', 'day', ['hero', 'tiles', 'now', 'story']);
		expect(detailLayout.order('feed', 'day')).toEqual([
			'hero',
			'tiles',
			'now',
			'night',
			'story',
			'colors'
		]);
		expect(detailLayout.changed('feed', 'day')).toBe(true);
	});

	it('hides a card and brings it back', () => {
		detailLayout.toggle('feed', 'day', 'now');
		expect(detailLayout.isHidden('feed', 'day', 'now')).toBe(true);
		expect(detailLayout.isHidden('feed', 'day', 'tiles')).toBe(false);
		detailLayout.toggle('feed', 'day', 'now');
		expect(detailLayout.isHidden('feed', 'day', 'now')).toBe(false);
	});

	it('keeps the day apart from week and month, which share one layout', () => {
		detailLayout.toggle('feed', 'day', 'tiles');
		expect(detailLayout.isHidden('feed', 'week', 'tiles')).toBe(false);
		detailLayout.toggle('feed', 'week', 'tiles');
		expect(detailLayout.isHidden('feed', 'month', 'tiles')).toBe(true);
		expect(detailLayout.isHidden('sleep', 'week', 'tiles')).toBe(false);
	});

	it('saves to this phone and goes back to the default on reset', () => {
		detailLayout.toggle('feed', 'day', 'now');
		expect(JSON.parse(localStorage.getItem('drimo-detail-layout')!)).toEqual({
			'feed:day': { order: [], hidden: ['now'] }
		});
		detailLayout.reset('feed', 'day');
		expect(detailLayout.changed('feed', 'day')).toBe(false);
		expect(localStorage.getItem('drimo-detail-layout')).toBe('{}');
	});
});
