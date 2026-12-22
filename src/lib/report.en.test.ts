// The report for the doctor in English. The Slovak side is in report.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIN, addDays, atTime, startOfDay } from './format';
import { setLang } from './i18n';
import {
	basisLabel,
	buildReport,
	celsius,
	daysText,
	dmy,
	gainText,
	hours,
	pumpText,
	reportText,
	statText,
	vitaminDText
} from './report';
import type { BabyEvent, BabyProfile } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

const today = startOfDay(new Date(2026, 9, 28, 12).getTime());
const now = atTime(today, 12, 0);
const at = (k: number, h: number, m = 0) => atTime(addDays(today, k), h, m);

let n = 0;
const ev = (e: Partial<BabyEvent> & Pick<BabyEvent, 'type' | 'start' | 'end'>): BabyEvent =>
	({ id: `e${n++}`, data: {}, createdBy: 'u', createdAt: 0, updatedAt: 0, ...e }) as BabyEvent;
const breast = (start: number, mins: number) =>
	ev({
		type: 'feed',
		start,
		end: start + mins * MIN,
		data: { kind: 'breast', segments: [{ side: 'L', start, end: start + mins * MIN }] }
	});

const baby: BabyProfile = {
	name: 'Robin',
	birthDate: '2026-10-01',
	feedingType: 'breast',
	weightRegained: false,
	maxFeedGapMin: 150,
	enabledTypes: [],
	nightStartHour: 21,
	nightEndHour: 7
};
const report = (events: BabyEvent[], b = baby) => buildReport({ events, baby: b, now, length: 7 });

describe('report numbers in English', () => {
	it('writes averages, ranges and decimals the English way', () => {
		expect(statText({ avg: 4, min: 3, max: 5 })).toBe('avg 4 (3–5)');
		expect(statText({ avg: 8.25, min: 8.25, max: 8.25 })).toBe('avg 8.3');
		expect(celsius(37.2)).toBe('37.2 °C');
		expect(hours(16 * 60 * MIN)).toBe('16.0');
		expect(dmy(now)).toBe('10/28/2026');
		expect(pumpText({ count: 3, ml: 180 })).toBe('3×, 180 ml in total');
	});

	it('says a weight change per week, or over the days it was measured', () => {
		expect(gainText({ perWeekG: 200, since: 0, gainG: 400, days: 14 })).toBe('+200 g/week');
		expect(gainText({ perWeekG: -438, since: 0, gainG: -250, days: 4 })).toBe('−250 g in 4 days');
		expect(gainText({ perWeekG: 1400, since: 0, gainG: 1200, days: 6 })).toBe('+1,200 g in 6 days');
	});
});

describe('report sentences in English', () => {
	it('says what the averages are taken from', () => {
		expect(basisLabel(report([]))).toBe('No entries for this period.');
		expect(basisLabel(report([breast(at(0, 6), 20)]))).toBe('Only today so far (until 12:00).');
		expect(basisLabel(report([breast(at(-1, 6), 20)]))).toBe(
			'Averages from 1 full day with entries; today (until 12:00) is only in the table.'
		);
		expect(basisLabel(report([breast(at(-2, 6), 20), breast(at(-1, 6), 20)]))).toBe(
			'Averages from 2 full days with entries; today (until 12:00) is only in the table.'
		);
	});

	it('counts the days and the vitamin D days', () => {
		const vit = (k: number) => ev({ type: 'vitaminD', start: at(k, 9), end: at(k, 9) });
		const r = report([vit(-1), vit(-2)]);
		expect(daysText(r)).toBe('7 days');
		expect(vitaminDText(r)).toBe('2 of 7 days');
		expect(vitaminDText(report([]))).toBe('none logged');
		const newborn = report([vit(0)], { ...baby, birthDate: '2026-10-28' });
		expect(daysText(newborn)).toBe('1 day');
		expect(vitaminDText(newborn)).toBe('1 of 1 day');
	});

	it('writes the plain-text summary', () => {
		const events = [
			...[1, 4, 7, 10, 13, 16, 19, 22].map((h) => breast(at(-1, h), 15)),
			ev({ type: 'sleep', start: at(-1, 23), end: at(0, 4) }),
			ev({ type: 'sleep', start: at(0, 9), end: null }),
			ev({
				type: 'diaper',
				start: at(-1, 8),
				end: at(-1, 8),
				data: { wet: true, dirty: true, color: 'red' }
			}),
			ev({ type: 'temp', start: at(-1, 20), end: at(-1, 20), data: { celsius: 37.2 } }),
			ev({
				type: 'growth',
				start: at(-1, 10),
				end: at(-1, 10),
				data: { weightG: 3800, headCm: 36 }
			}),
			ev({ type: 'growth', start: at(-6, 10), end: at(-6, 10), data: { weightG: 3600 } }),
			ev({ type: 'note', start: at(-1, 15), end: at(-1, 15), note: 'Spitting up' })
		];
		const text = reportText(report(events), baby);
		for (const line of [
			'Report for the doctor: Robin',
			'Born 10/1/2026, age 3 weeks 6 days',
			'Period 10/22 – 10/28/2026 (7 days), created 10/28/2026 12:00',
			'FEEDING',
			'• Feeds a day: avg 8',
			'• Nursing a day: avg 2 h 00 min',
			'• Longest gap: 3 h 00 min (10/27 01:00 – 04:00)',
			'SLEEP',
			'• Total per 24 h: avg 1 h 00 min',
			'• Night / day: avg 1 h 00 min / 0 min',
			'• Longest stretch: 5 h 00 min (10/27 23:00)',
			'DIAPERS',
			'• Wet a day: avg 1',
			'• Stool color: With blood 1× (10/27 08:00)',
			'GROWTH',
			'• Latest weight: 3,800 g (10/27)',
			'• Gain: +278 g/week (since 10/22)',
			'• Measured 10/27 10:00: 3,800 g, head 36 cm',
			'TEMPERATURE',
			'• 10/27 20:00: 37.2 °C',
			'VITAMIN D AND MEDICINE',
			'• Vitamin D: none logged',
			'NOTES',
			'• 10/27 15:00 Note: Spitting up',
			'BY DAY (feeds | sleep h | wet | dirty)',
			'Tue 10/27: 8 | 1.0 | 1 | 1',
			'Wed 10/28 (today): 0 | 7.0 | 0 | 0',
			'Thu 10/22: no entries',
			'It is not medical advice'
		])
			expect(text).toContain(line);
	});

	it('marks a sleep that is still running, and says when nothing was logged', () => {
		const text = reportText(report([ev({ type: 'sleep', start: at(0, 2), end: null })]), baby);
		expect(text).toContain('• Longest stretch: 10 h 00 min (10/28 02:00, ongoing)');
		expect(text).toContain('FEEDING\n• No entries');
		expect(text).toContain('DIAPERS\n• No entries');
		expect(text).toContain('• No measurements');
	});
});
