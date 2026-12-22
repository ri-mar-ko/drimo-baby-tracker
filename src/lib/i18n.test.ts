import { afterEach, describe, expect, it } from 'vitest';
import {
	currentLang,
	inLang,
	dateFormatter,
	g,
	languages,
	numberFormatter,
	pickLang,
	setLang,
	setSexSource,
	t
} from './i18n';
import { pluralEn, pluralSk } from './i18n/grammar';
import type { Sex } from './types';

afterEach(() => {
	setLang('sk');
	setSexSource(() => undefined);
});

describe('g', () => {
	it('picks the form by the sex passed in, masculine while unset', () => {
		expect(g('zaspal', 'zaspala', 'm')).toBe('zaspal');
		expect(g('zaspal', 'zaspala', 'f')).toBe('zaspala');
		expect(g('zaspal', 'zaspala', undefined)).toBe('zaspal');
	});

	it("follows the registered baby's sex, also in the shared strings", () => {
		let sex: Sex | undefined = 'f';
		setSexSource(() => sex);
		expect(g('zaspal', 'zaspala')).toBe('zaspala');
		expect(t.sleep.wokeSelf).toBe('Zobudila sa sama');
		expect(t.sleep.wokeUs).toBe('Zobudili sme ju');
		expect(t.sleep.lightSleepTip).toContain('zobuď ju do limitu');
		sex = 'm';
		expect(t.sleep.wokeSelf).toBe('Zobudil sa sám');
		expect(t.sleep.wokeQuestion).toBe('Ako sa zobudil?');
		expect(t.common.notePlaceholder).toBe('Napr. nepokojný po kŕmení');
	});
});

describe('the language', () => {
	it('starts in the one chosen on the phone', () => {
		expect(pickLang('sk', 'en-US')).toBe('sk');
		expect(pickLang('en', 'sk-SK')).toBe('en');
	});

	it('otherwise is Slovak on a Slovak phone and English everywhere else', () => {
		expect(pickLang(null, 'sk-SK')).toBe('sk');
		expect(pickLang(null, 'sk')).toBe('sk');
		expect(pickLang(null, 'en-GB')).toBe('en');
		expect(pickLang(null, 'de-AT')).toBe('en');
		expect(pickLang(null, undefined)).toBe('en');
		expect(pickLang('xx', 'cs-CZ')).toBe('en');
	});

	it('switches the dictionary in place', () => {
		expect(currentLang()).toBe('sk');
		expect(t.common.save).toBe('Uložiť');
		setLang('en');
		expect(currentLang()).toBe('en');
		expect(t.common.save).toBe('Save');
		expect(t.sleep.wokeSelf).toBe('Woke naturally');
	});

	it('borrows another language for one piece of text and switches back', () => {
		setLang('sk');
		expect(inLang('en', () => t.common.save)).toBe('Save');
		expect(t.common.save).toBe('Uložiť');
		expect(() =>
			inLang('en', () => {
				throw new Error('x');
			})
		).toThrow();
		expect(currentLang()).toBe('sk');
	});

	it('offers each language under its own name', () => {
		expect(languages).toEqual([
			{ value: 'en', label: 'English' },
			{ value: 'sk', label: 'Slovenčina' }
		]);
	});
});

describe('plurals', () => {
	it('has two forms in English', () => {
		expect([0, 1, 2, 5].map((n) => pluralEn(n, 'day', 'days'))).toEqual([
			'days',
			'day',
			'days',
			'days'
		]);
	});

	it('has three forms in Slovak: 1, 2–4 and the rest', () => {
		expect([0, 1, 2, 4, 5, 21].map((n) => pluralSk(n, 'deň', 'dni', 'dní'))).toEqual([
			'dní',
			'deň',
			'dni',
			'dni',
			'dní',
			'dní'
		]);
	});
});

describe('formatters', () => {
	const at = new Date(2026, 11, 17, 14, 5).getTime();
	// Made once, like the ones at the top of a module; they follow the language.
	const clock = dateFormatter({ hour: '2-digit', minute: '2-digit' });
	const date = dateFormatter({ day: 'numeric', month: 'numeric' });
	const grams = numberFormatter();

	it('follow the language', () => {
		expect(date.format(at)).toBe('17. 12.');
		expect(grams.format(3420)).toBe('3\u00a0420');
		setLang('en', 'en-US');
		expect(date.format(at)).toBe('12/17');
		expect(grams.format(3420)).toBe('3,420');
		setLang('en', 'en-GB');
		expect(date.format(at)).toBe('17/12');
	});

	it('keep the 24-hour clock in every language', () => {
		const midnight = new Date(2026, 11, 17, 0, 7).getTime();
		expect(clock.format(at)).toBe('14:05');
		setLang('en', 'en-US');
		expect(clock.format(at)).toBe('14:05');
		expect(clock.format(midnight)).toBe('00:07');
		setLang('en', 'en-GB');
		expect(clock.format(at)).toBe('14:05');
	});
});
