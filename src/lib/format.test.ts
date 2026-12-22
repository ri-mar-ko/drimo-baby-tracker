import { describe, expect, it } from 'vitest';
import {
	ageCalendar,
	ageLabel,
	ageOrdinal,
	ageParts,
	cmTyped,
	dayShort,
	dayTitle,
	gramsTyped,
	onDay,
	spanMin
} from './format';

describe('ageParts', () => {
	it('uses plain days for the first two weeks', () => {
		expect(ageParts(0)).toEqual([{ n: 0, unit: 'dní' }]);
		expect(ageParts(1)).toEqual([{ n: 1, unit: 'deň' }]);
		expect(ageParts(13)).toEqual([{ n: 13, unit: 'dní' }]);
	});

	it('shows weeks and the days left over', () => {
		expect(ageParts(15)).toEqual([
			{ n: 2, unit: 'týždne' },
			{ n: 1, unit: 'deň' }
		]);
		expect(ageParts(62)).toEqual([
			{ n: 8, unit: 'týždňov' },
			{ n: 6, unit: 'dní' }
		]);
	});

	it('drops a zero remainder', () => {
		expect(ageParts(14)).toEqual([{ n: 2, unit: 'týždne' }]);
		expect(ageParts(63)).toEqual([{ n: 2, unit: 'mesiace' }]);
	});

	it('shows months and the weeks left over', () => {
		expect(ageParts(70)).toEqual([
			{ n: 2, unit: 'mesiace' },
			{ n: 1, unit: 'týždeň' }
		]);
	});
});

describe('ageLabel', () => {
	it('reads as one line for the age guide', () => {
		expect(ageLabel(9)).toBe('9 dní');
		expect(ageLabel(14)).toBe('2 týždne');
		expect(ageLabel(15)).toBe('2 týždne 1 deň');
		expect(ageLabel(100)).toBe('3 mesiace 1 týždeň');
	});
});

describe('spanMin', () => {
	it('counts the minutes the clock shows, not the seconds', () => {
		const at = (h: number, m: number, s: number) => new Date(2026, 10, 7, h, m, s).getTime();
		// 22:19:50 → 22:27:10 reads 22:19–22:27: 8 min, though only 7 min 20 s passed
		expect(spanMin(at(22, 19, 50), at(22, 27, 10))).toBe(8);
		expect(spanMin(at(22, 19, 10), at(22, 27, 50))).toBe(8);
		expect(spanMin(at(22, 19, 0), at(22, 19, 59))).toBe(0);
		expect(spanMin(at(23, 50, 0), at(0, 10, 0) + 86_400_000)).toBe(20);
	});
});

describe('ageOrdinal', () => {
	it('counts from 1: the birth day is the first day of the first week', () => {
		expect(ageOrdinal(0)).toBe('1. deň');
		expect(ageOrdinal(13)).toBe('14. deň');
		expect(ageOrdinal(14)).toBe('15. deň · 3. týždeň');
		expect(ageOrdinal(21)).toBe('22. deň · 4. týždeň');
		expect(ageOrdinal(100)).toBe('15. týždeň · 4. mesiac');
	});
});

describe('days for the time editor', () => {
	const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
	const now = at(17, 20, 43);

	it('names today, yesterday and older days', () => {
		expect(dayShort(at(17, 8), now)).toBe('dnes');
		expect(dayShort(at(16, 23, 59), now)).toBe('včera');
		expect(dayShort(at(15, 8), now)).toBe('ut 15. 12.');
		expect(dayTitle(at(17, 8), now)).toBe('Dnes, štvrtok 17. 12.');
		expect(dayTitle(at(16, 8), now)).toBe('Včera, streda 16. 12.');
		expect(dayTitle(at(15, 8), now)).toBe('Utorok 15. 12.');
	});

	it('moves a time to another day and keeps the clock time', () => {
		expect(onDay(at(15, 0), at(17, 20, 43))).toBe(at(15, 20, 43));
		// across the autumn clock change (25 October 2026, a 25-hour day)
		const before = new Date(2026, 9, 26, 7, 30).getTime();
		const day = new Date(2026, 9, 24).getTime();
		expect(new Date(onDay(day, before)).getHours()).toBe(7);
		expect(new Date(onDay(day, before)).getDate()).toBe(24);
	});
});

describe('numbers as typed', () => {
	it('reads a weight in grams or in kilograms', () => {
		expect(gramsTyped('3450')).toBe(3450);
		expect(gramsTyped('3,45')).toBe(3450);
		expect(gramsTyped('3.5')).toBe(3500);
		expect(gramsTyped(' 4 120 ')).toBe(4120);
		expect(gramsTyped('')).toBeUndefined();
		expect(gramsTyped('abc')).toBeUndefined();
		expect(gramsTyped(0)).toBeUndefined();
	});

	it('reads a length with a decimal comma', () => {
		expect(cmTyped('50,5')).toBe(50.5);
		expect(cmTyped('50')).toBe(50);
		expect(cmTyped('50,')).toBe(50);
		expect(cmTyped('')).toBeUndefined();
	});
});

describe('ageCalendar', () => {
	const on = (y: number, m: number, d: number) => new Date(y, m - 1, d, 15).getTime();
	it('counts whole months and the days since the monthday', () => {
		expect(ageCalendar('2026-10-20', on(2026, 12, 18))).toEqual({ months: 1, days: 28 });
		expect(ageCalendar('2026-10-20', on(2026, 12, 20))).toEqual({ months: 2, days: 0 });
		expect(ageCalendar('2026-10-20', on(2026, 10, 25))).toEqual({ months: 0, days: 5 });
		expect(ageCalendar('2026-10-20', on(2027, 10, 20))).toEqual({ months: 12, days: 0 });
	});
	it('handles a birth on the 31st in shorter months', () => {
		expect(ageCalendar('2026-01-31', on(2026, 2, 28))).toEqual({ months: 1, days: 0 });
		expect(ageCalendar('2026-01-31', on(2026, 3, 1))).toEqual({ months: 1, days: 1 });
	});
});
