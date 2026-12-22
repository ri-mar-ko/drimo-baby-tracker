import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN } from './format';
import {
	awakeSince,
	defaultOrder,
	layoutFor,
	tapGuard,
	unusedWidgets,
	widgetTitle,
	type Slot
} from './homeWidgets';
import { DEFAULT_TYPES, type BabyEvent } from './types';

const none = { order: [], hidden: [] };
const ALL = [...DEFAULT_TYPES, 'meal' as const];
const ids = (slots: Slot[]) => slots.map((s) => s.id);

describe('layoutFor', () => {
	it('follows the age default until the parent moves something', () => {
		expect(ids(layoutFor(none, 20, ALL))).toEqual(defaultOrder(20));
		expect(ids(layoutFor(none, 200, ALL))).toEqual(defaultOrder(200));
	});

	it('keeps the action widgets first at every age', () => {
		for (const age of [0, 50, 130, 300])
			expect(defaultOrder(age).slice(0, 3)).toEqual(['sleep', 'feed', 'diaper']);
	});

	it('shows every widget until a parent hides one, the tummy tile too', () => {
		const on = (saved: Parameters<typeof layoutFor>[0]) =>
			layoutFor(saved, 20, ALL).find((s) => s.id === 'tummy')?.on;
		expect(on(none)).toBe(true);
		// a phone that added the tile when it was off by default keeps it
		expect(on({ ...none, shown: ['tummy'] })).toBe(true);
		expect(on({ ...none, hidden: ['tummy'] })).toBe(false);
		expect(layoutFor(none, 20, ALL).filter((s) => !s.on)).toEqual([]);
		expect(layoutFor({ ...none, hidden: ['vitaminD'] }, 20, ALL).at(-2)).toEqual({
			id: 'vitaminD',
			on: false
		});
	});

	it('closes Home with Daily and then Other at every age', () => {
		for (const age of [0, 50, 130, 300])
			expect(defaultOrder(age).slice(-2)).toEqual(['vitaminD', 'other']);
	});

	it('keeps a saved order and marks hidden widgets', () => {
		const saved = {
			order: defaultOrder(20).toReversed(),
			hidden: ['diaper' as const],
			// left by a phone that added the tummy tile when it was off by default
			shown: ['tummy' as const]
		};
		const slots = layoutFor(saved, 20, ALL);
		expect(ids(slots)).toEqual(defaultOrder(20).toReversed());
		expect(slots.find((s) => s.id === 'diaper')?.on).toBe(false);
		expect(slots.filter((s) => !s.on)).toHaveLength(1);
	});

	it('places a widget the saved order does not know after its default neighbour', () => {
		const saved = { order: ['feed', 'sleep', 'diaper', 'other'] as const, hidden: [] };
		expect(ids(layoutFor({ ...saved, order: [...saved.order] }, 20, DEFAULT_TYPES))).toEqual([
			'feed',
			'sleep',
			'diaper',
			'growth',
			'tummy',
			'vitaminD',
			'other'
		]);
	});

	it('leaves out widgets whose entry type is switched off, and unknown ids', () => {
		const saved = { order: ['nonsense', 'sleep'] as never[], hidden: [] };
		const slots = layoutFor(saved, 20, ['sleep', 'feed', 'diaper'], ['vitaminD']);
		expect(ids(slots)).toEqual(['sleep', 'feed', 'diaper', 'other']);
	});
});

describe('unusedWidgets', () => {
	const now = 100 * DAY;
	const ev = (type: BabyEvent['type'], daysAgo: number) =>
		({ type, start: now - daysAgo * DAY, end: now - daysAgo * DAY, data: {} }) as BabyEvent;
	const slots = layoutFor(none, 60, DEFAULT_TYPES);

	it('offers nothing to a family younger than two weeks', () => {
		expect(unusedWidgets([ev('sleep', 3), ev('feed', 1)], slots, now)).toEqual([]);
	});

	it('offers widgets without an entry for two weeks', () => {
		const events = [ev('sleep', 20), ev('tummy', 16), ev('diaper', 2), ev('feed', 1)];
		expect(unusedWidgets(events, slots, now)).toEqual(['tummy', 'vitaminD']);
	});

	it('skips hidden widgets and a family that stopped logging', () => {
		const events = [ev('sleep', 20), ev('feed', 1)];
		const hidden = slots.map((s) => (s.id === 'tummy' ? { ...s, on: false } : s));
		expect(unusedWidgets(events, hidden, now)).toEqual(['diaper', 'vitaminD']);
		expect(unusedWidgets([ev('sleep', 20)], slots, now)).toEqual([]);
	});

	it('does not ask about a widget it is told to skip (Daily never set up)', () => {
		const events = [ev('sleep', 20), ev('tummy', 16), ev('diaper', 2), ev('feed', 1)];
		expect(unusedWidgets(events, slots, now, ['vitaminD'])).toEqual(['tummy']);
	});
});

describe('widgetTitle', () => {
	it('names Daily after its one item', () => {
		expect(widgetTitle('vitaminD', ['Vitamín D'])).toBe('Vitamín D');
		expect(widgetTitle('vitaminD', ['Vitamín D', 'Probiotiká'])).toBe('Denne');
		expect(widgetTitle('vitaminD')).toBe('Denne');
		expect(widgetTitle('tummy', ['Vitamín D'])).toBe('Bruško');
	});
});

describe('awakeSince', () => {
	const now = new Date(2026, 11, 17, 0, 10).getTime();

	it('says how long, with no day for a wake-up today', () => {
		const woke = new Date(2026, 11, 17, 0, 5).getTime();
		expect(awakeSince(woke, now)).toEqual({ ms: 5 * MIN, day: null });
	});

	it('marks a wake-up before midnight with its day', () => {
		const woke = new Date(2026, 11, 16, 23, 0).getTime();
		expect(awakeSince(woke, now)).toEqual({ ms: 70 * MIN, day: 'včera' });
	});

	it('shows nothing from a day back: a gap in the record', () => {
		expect(awakeSince(now - 29 * HOUR, now)).toBeNull();
		expect(awakeSince(now - 24 * HOUR, now)).toBeNull();
		expect(awakeSince(null, now)).toBeNull();
	});
});

describe('tapGuard', () => {
	it('takes a second tap on the same button within 1.5 s as a double tap', () => {
		const ok = tapGuard();
		expect(ok('wet', 0)).toBe(true);
		expect(ok('wet', 400)).toBe(false);
		expect(ok('wet', 1400)).toBe(false);
		expect(ok('wet', 1600)).toBe(true);
	});

	it('lets a different button through at once', () => {
		const ok = tapGuard();
		expect(ok('wet', 0)).toBe(true);
		expect(ok('dirty', 200)).toBe(true);
		expect(ok('wet', 400)).toBe(true);
	});
});
