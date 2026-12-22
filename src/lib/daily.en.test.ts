// The daily items in English. The Slovak side is in daily.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dailyRows } from './daily';
import { setLang } from './i18n';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

describe('daily items in English', () => {
	it('names vitamin D in the language, and the family items as they were written', () => {
		const day = new Date(2026, 5, 15).getTime();
		const rows = dailyRows([], day, ['vitaminD'], [{ id: 'a1', name: 'Probiotiká' }]);
		expect(rows.map((r) => r.name)).toEqual(['Vitamin D', 'Probiotiká']);
	});
});
