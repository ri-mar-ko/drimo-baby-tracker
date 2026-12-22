// The formatters in English. The Slovak side is in format.test.ts and dayNavLabel.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	ageLabel,
	ageOrdinal,
	dayHint,
	dayNavLabel,
	dayShort,
	dayTitle,
	duration,
	monthLabel,
	time
} from './format';
import { setLang } from './i18n';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

const at = (d: number, h = 12, m = 0) => new Date(2026, 11, d, h, m).getTime();
const now = at(17, 14, 5);

describe('in English', () => {
	it('names today, yesterday and older days', () => {
		expect(dayTitle(at(17), now)).toBe('Today, Thursday, 12/17');
		expect(dayTitle(at(16), now)).toBe('Yesterday, Wednesday, 12/16');
		expect(dayTitle(at(15), now)).toBe('Tuesday, 12/15');
		expect(dayShort(at(17), now)).toBe('today');
		expect(dayShort(at(16), now)).toBe('yesterday');
		expect(dayShort(at(15), now)).toBe('Tue 12/15');
		expect(dayHint(at(17), now)).toBe('');
		expect(dayHint(at(16), now)).toBe('yesterday');
		expect(dayHint(at(10), now)).toBe('12/10');
	});

	it('keeps the day navigator short', () => {
		expect(dayNavLabel(at(17), now)).toBe('Today, Thursday, 12/17');
		expect(dayNavLabel(at(16), now)).toBe('Yesterday, Wed 12/16');
		expect(dayNavLabel(at(14), now)).toBe('Mon 12/14');
	});

	it('puts the day first outside the US', () => {
		setLang('en', 'en-GB');
		expect(dayTitle(at(17), now)).toBe('Today, Thursday 17/12');
		expect(dayShort(at(15), now)).toBe('Tue 15/12');
		setLang('en', 'en-US');
	});

	it('shows time on the 24-hour clock', () => {
		expect(time(now)).toBe('14:05');
		expect(time(at(17, 0, 30))).toBe('00:30');
		expect(monthLabel(now)).toBe('December 2026');
	});

	it('writes durations and ages', () => {
		expect(duration(65 * 60_000)).toBe('1 h 05 min');
		expect(duration(45_000, { seconds: true })).toBe('45 s');
		expect(ageLabel(1)).toBe('1 day');
		expect(ageLabel(15)).toBe('2 weeks 1 day');
		expect(ageLabel(100)).toBe('3 months 1 week');
		expect(ageOrdinal(0)).toBe('Day 1');
		expect(ageOrdinal(21)).toBe('Day 22 · Week 4');
		expect(ageOrdinal(100)).toBe('Week 15 · Month 4');
	});
});
