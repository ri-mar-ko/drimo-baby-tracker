import { describe, expect, it } from 'vitest';
import { dayFraction, periodLabel } from './periods';

describe('periodLabel', () => {
	it('ends the spring clock-change week on Sunday', () => {
		// 23-29 March 2026; the clocks go forward on Sunday 29 March
		expect(periodLabel('week', new Date(2026, 2, 25).getTime())).toBe('23. 3. – 29. 3. 2026');
		expect(periodLabel('week', new Date(2026, 9, 21).getTime())).toBe('19. 10. – 25. 10. 2026');
	});
});

describe('dayFraction', () => {
	it('places a time by the clock, also on the 23- and 25-hour days', () => {
		const spring = new Date(2027, 2, 28).getTime();
		const autumn = new Date(2026, 9, 25).getTime();
		expect(dayFraction(spring, new Date(2027, 2, 28, 6, 0).getTime())).toBe(0.25);
		expect(dayFraction(autumn, new Date(2026, 9, 25, 18, 0).getTime())).toBe(0.75);
		expect(dayFraction(autumn, new Date(2026, 9, 25, 23, 30).getTime())).toBeCloseTo(23.5 / 24);
	});

	it('keeps other days to their edges', () => {
		const day = new Date(2026, 10, 20).getTime();
		expect(dayFraction(day, day - 1)).toBe(0);
		expect(dayFraction(day, new Date(2026, 10, 21, 3).getTime())).toBe(1);
	});
});
