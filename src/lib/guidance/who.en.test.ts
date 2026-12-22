import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { percentileText } from './who';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

describe('percentileText in English', () => {
	it('words the percentile neutrally, tails included', () => {
		expect(percentileText(42.4)).toBe('≈ 42nd percentile');
		expect(percentileText(1)).toBe('≈ 1st percentile');
		expect(percentileText(53)).toBe('≈ 53rd percentile');
		expect(percentileText(0.3)).toBe('below 1st percentile');
		expect(percentileText(99.7)).toBe('above 99th percentile');
	});
});
