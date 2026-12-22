// The text homeWidgets.ts builds, in English. The Slovak side is in homeWidgets.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HOUR, MIN } from './format';
import { WIDGETS, awakeSince, feedToday, widgetTitle } from './homeWidgets';
import { setLang, t } from './i18n';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

describe('in English', () => {
	it('titles the widgets in the current language', () => {
		expect(WIDGETS.sleep.title).toBe('Sleep');
		expect(WIDGETS.feed.title).toBe('Feeding');
		expect(WIDGETS.diaper.title).toBe('Diapers');
		expect(WIDGETS.tummy.title).toBe('Tummy time');
		expect(WIDGETS.meal.title).toBe('Meal');
		expect(WIDGETS.growth.title).toBe('Growth');
		expect(WIDGETS.other.title).toBe('Other');
	});

	it('names Daily after its one item', () => {
		expect(widgetTitle('vitaminD', ['Vitamin D'])).toBe('Vitamin D');
		expect(widgetTitle('vitaminD', ['Vitamin D', 'Probiotics'])).toBe('Daily');
		expect(widgetTitle('vitaminD')).toBe('Daily');
	});

	it("labels today's feeding for each way of feeding", () => {
		const sum = { feeds: 4, breastMs: HOUR + 20 * MIN, bottleMl: 120 };
		expect(feedToday(sum, 'formula')).toEqual({
			label: 'bottle today',
			lead: '4×',
			value: '120 ml'
		});
		expect(feedToday(sum, 'mixed')).toEqual({
			label: 'today · bottle 120 ml',
			lead: '4×',
			value: '1 h 20 min'
		});
		expect(feedToday({ ...sum, bottleMl: 0 }, 'mixed').label).toBe('nursing today');
		expect(feedToday(sum, 'breast').label).toBe('nursing today');
	});

	it('marks a wake-up before midnight with its day', () => {
		const now = new Date(2026, 11, 17, 0, 10).getTime();
		const woke = new Date(2026, 11, 16, 23, 0).getTime();
		expect(awakeSince(woke, now)).toEqual({ ms: 70 * MIN, day: 'yesterday' });
	});
});

describe('counted words on Home', () => {
	it('counts in English', () => {
		expect(t.widgets.diaper.count(1)).toBe('1 diaper');
		expect(t.widgets.diaper.count(5)).toBe('5 diapers');
		expect(t.widgets.diaper.todayCount(2)).toBe('today · 2 diapers');
		expect(t.widgets.sleep.naps(1, null)).toBe('1 nap');
		expect(t.widgets.sleep.naps(3, '5 h 10 min')).toBe('3 naps · longest at night 5 h 10 min');
		expect(t.widgets.growth.daysAgo(3)).toBe('3 days ago');
		expect(t.home.age.days(1)).toBe('1 day');
		expect(t.home.age.weeks(1, 0)).toBe('1 week');
		expect(t.home.age.weeks(3, 2)).toBe('3 weeks and 2 days');
		expect(t.home.age.months(0, 20)).toBe('under a month');
		expect(t.home.age.months(2, 1)).toBe('2 months and 1 day');
		expect(t.live.tummy.today(12, 30)).toBe('Today 12 of 30 min');
		expect(t.live.tummy.today(12, 0)).toBe('Today 12 min');
	});

	it('keeps the Slovak forms for 1, 2–4 and 5 and more', () => {
		setLang('sk');
		try {
			expect(t.widgets.diaper.count(1)).toBe('1 plienka');
			expect(t.widgets.diaper.count(3)).toBe('3 plienky');
			expect(t.widgets.diaper.count(5)).toBe('5 plienok');
			expect(t.widgets.diaper.wetMin(6)).toBe('aspoň 6 mokrých za deň');
			expect(t.widgets.sleep.naps(2, null)).toBe('2 zdriemnutia');
			expect(t.home.age.weeks(5, 1)).toBe('5 týždňov a 1 deň');
			expect(t.home.age.months(1, 0)).toBe('1 mesiac');
			expect(t.home.age.running(3, 1, 1)).toBe('3.\u00a0deň · 1.\u00a0týždeň · 1.\u00a0mesiac');
		} finally {
			setLang('en', 'en-US');
		}
	});
});
