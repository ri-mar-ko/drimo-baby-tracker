import { describe, expect, it } from 'vitest';
import { dayNavLabel } from './format';

describe('dayNavLabel', () => {
	const now = new Date(2026, 11, 17, 9, 30).getTime();
	it('says today in full', () => {
		expect(dayNavLabel(new Date(2026, 11, 17).getTime(), now)).toBe('Dnes, štvrtok 17. 12.');
	});
	it('says another day short, so it fits next to the Today button', () => {
		expect(dayNavLabel(new Date(2026, 11, 16).getTime(), now)).toBe('Včera, st 16. 12.');
		expect(dayNavLabel(new Date(2026, 11, 14).getTime(), now)).toBe('Po 14. 12.');
		expect(
			dayNavLabel(new Date(2026, 11, 27, 15).getTime(), new Date(2026, 11, 28).getTime())
		).toBe('Včera, ne 27. 12.');
	});
});
