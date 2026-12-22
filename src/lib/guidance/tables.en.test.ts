// The age tables' text in English. The Slovak side is in tables.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { diaperMinText, lookup, tummyGuide, tummyTargetMin } from './tables';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

describe('tables in English', () => {
	it('the daily diaper minimum', () => {
		expect(diaperMinText(1)).toBe('at least 1 wet, 1 dirty a day');
		expect(diaperMinText(5)).toBe('at least 5 wet, 2 dirty a day');
		expect(diaperMinText(43)).toBe('at least 6 wet a day');
		expect(diaperMinText(367)).toBeNull();
	});

	it('the tummy-time hints, read when asked for', () => {
		expect([10, 20, 40, 100].map((d) => lookup(tummyGuide, d).hint)).toEqual([
			'1–2 min, 2–3× a day',
			'2–3 min, 3–4× a day',
			'3–5 min, several times a day',
			'~30 min total, in short sessions'
		]);
		setLang('sk');
		expect(lookup(tummyGuide, 10).hint).toBe('1–2 min, 2–3× denne');
		setLang('en', 'en-US');
		expect(lookup(tummyTargetMin, 100)).toBe(30);
	});
});
