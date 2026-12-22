import { describe, expect, it } from 'vitest';
import { dailyEntry, dailyPlan, dailyReminders, dailyRows } from './daily';
import { HOUR, MIN } from './format';
import type { BabyEvent } from './types';

const day = new Date(2026, 5, 15).getTime();
const ev = (type: string, at: number, data = {}) =>
	({ id: `${type}${at}`, type, start: at, end: at, data }) as BabyEvent;
const items = [{ id: 'a1', name: 'Probiotiká', remindMin: 9 * 60 }];

describe('dailyRows', () => {
	it('lists vitamin D when its type is on, then the family items', () => {
		const rows = dailyRows([], day, ['vitaminD'], items);
		expect(rows.map((r) => r.name)).toEqual(['Vitamín D', 'Probiotiká']);
		expect(dailyRows([], day, [], items).map((r) => r.id)).toEqual(['a1']);
	});

	it('ticks an item off by its own entry of that day', () => {
		const events = [
			ev('vitaminD', day + 8 * HOUR),
			ev('medicine', day - HOUR, { name: 'Probiotiká', daily: 'a1' }),
			ev('medicine', day + 9 * HOUR, { name: 'Iné' })
		];
		const rows = dailyRows(events, day, ['vitaminD'], items);
		expect(rows[0].done).not.toBeNull();
		expect(rows[1].done).toBeNull();
	});

	it('also counts the same medicine logged by hand', () => {
		const byHand = ev('medicine', day + 9 * HOUR, { name: ' probiotiká', dose: '5 kv' });
		expect(dailyRows([byHand], day, [], items)[0].done).toBe(byHand);
		expect(dailyRows([{ ...byHand, deleted: true }], day, [], items)[0].done).toBeNull();
	});
});

describe('dailyEntry', () => {
	const at = day + 8 * HOUR;

	it('writes vitamin D as its own entry type', () => {
		const [vitamin] = dailyRows([], day, ['vitaminD']);
		expect(dailyEntry(vitamin, at)).toEqual({ type: 'vitaminD', start: at, end: at, data: {} });
	});

	it('writes a family item as a medicine, with the amount the parents wrote', () => {
		const both = [...items, { id: 'b2', name: 'Kvapky', dose: '5 kv' }];
		const [plain, drops] = dailyRows([], day, [], both);
		expect(dailyEntry(plain, at).data).toEqual({ name: 'Probiotiká', daily: 'a1' });
		expect(dailyEntry(drops, at).data).toEqual({ name: 'Kvapky', daily: 'b2', dose: '5 kv' });
		// the entry ticks its own row off
		const entry = { id: 'x', ...dailyEntry(drops, at) } as BabyEvent;
		expect(dailyRows([entry], day, [], both)[1].done).toBe(entry);
	});
});

describe('dailyReminders', () => {
	it('reminds only of items with a time that are still open', () => {
		const rows = dailyRows([], day, ['vitaminD'], items);
		expect(dailyReminders(rows, day, day + 8 * HOUR)).toEqual([
			{ id: 'a1', name: 'Probiotiká', at: day + 9 * HOUR }
		]);
		const done = dailyRows(
			[ev('medicine', day + HOUR, { name: 'Probiotiká', daily: 'a1' })],
			day,
			[],
			items
		);
		expect(dailyReminders(done, day, day + 8 * HOUR)).toEqual([]);
		// Long past its time today: not sent late.
		expect(dailyReminders(rows, day, day + 9 * HOUR + 30 * MIN)).toEqual([]);
	});
});

describe('dailyReminders on the clock-change days', () => {
	it('keeps the clock time when the day has 23 or 25 hours', () => {
		const rows = dailyRows([], 0, [], [{ id: 'a1', name: 'Probiotiká', remindMin: 8 * 60 + 30 }]);
		for (const d of [new Date(2027, 2, 28), new Date(2027, 9, 31)]) {
			const day = d.getTime();
			const [r] = dailyReminders(rows, day, day);
			expect(new Date(r.at).getHours()).toBe(8);
			expect(new Date(r.at).getMinutes()).toBe(30);
		}
	});
});

describe('dailyPlan', () => {
	it("plans tomorrow's reminder too, so it goes out when nobody opens the app", () => {
		const tomorrow = day + 24 * HOUR;
		// Evening: today's is long past, tomorrow's is planned.
		expect(dailyPlan([], day + 22 * HOUR, [], items)).toEqual([
			{ id: 'a1', name: 'Probiotiká', at: tomorrow + 9 * HOUR }
		]);
		// Morning: today's (still open) and tomorrow's.
		expect(dailyPlan([], day + 8 * HOUR, [], items).map((r) => r.at)).toEqual([
			day + 9 * HOUR,
			tomorrow + 9 * HOUR
		]);
		// Ticked off today: only tomorrow's.
		const done = [ev('medicine', day + 7 * HOUR, { name: 'Probiotiká', daily: 'a1' })];
		expect(dailyPlan(done, day + 8 * HOUR, [], items).map((r) => r.at)).toEqual([
			tomorrow + 9 * HOUR
		]);
	});
});
