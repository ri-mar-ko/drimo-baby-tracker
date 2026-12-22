import { describe, expect, it } from 'vitest';
import { diaperMinText } from './tables';

describe('diaperMinText', () => {
	it('uses the Slovak forms for 1, 2-4 and 5+', () => {
		expect(diaperMinText(1)).toBe('aspoň 1 mokrá, 1 pokakaná denne');
		expect(diaperMinText(2)).toBe('aspoň 2 mokré, 1 pokakaná denne');
		expect(diaperMinText(3)).toBe('aspoň 3 mokré, 2 pokakané denne');
		expect(diaperMinText(5)).toBe('aspoň 5 mokrých, 2 pokakané denne');
		expect(diaperMinText(20)).toBe('aspoň 6 mokrých, 2 pokakané denne');
	});

	it('leaves out poop once it has no minimum', () => {
		expect(diaperMinText(43)).toBe('aspoň 6 mokrých denne');
	});

	it('has no line after the first year', () => {
		expect(diaperMinText(366)).toBe('aspoň 6 mokrých denne');
		expect(diaperMinText(367)).toBeNull();
	});
});
