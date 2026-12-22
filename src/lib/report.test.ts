import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN, addDays, atTime, startOfDay } from './format';
import {
	buildReport,
	basisLabel,
	gainText,
	reportText,
	statText,
	vitaminDText,
	weeklyGain
} from './report';
import type { BabyEvent, BabyProfile, PooColor } from './types';

// Europe/Bratislava (vitest env): clocks go back on Sunday 25 October 2026.
const today = startOfDay(new Date(2026, 9, 28, 12).getTime());
const now = atTime(today, 12, 0);
const day = (k: number) => addDays(today, k);
const at = (k: number, h: number, m = 0) => atTime(day(k), h, m);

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
const bottle = (start: number, ml: number) =>
	ev({ type: 'feed', start, end: start, data: { kind: 'bottle', ml, milk: 'formula' } });
const sleep = (start: number, end: number | null) => ev({ type: 'sleep', start, end });
const diaper = (start: number, wet: boolean, dirty: boolean, color?: PooColor) =>
	ev({ type: 'diaper', start, end: start, data: { wet, dirty, color } });

const baby: BabyProfile = {
	name: 'Adam',
	birthDate: '2026-10-01',
	feedingType: 'breast',
	weightRegained: false,
	maxFeedGapMin: 150,
	enabledTypes: [],
	nightStartHour: 21,
	nightEndHour: 7
};
const report = (events: BabyEvent[], length: 7 | 14 = 7) =>
	buildReport({ events, baby, now, length });

describe('buildReport', () => {
	it('uses local calendar days across the clock change, today last', () => {
		const r = report([]);
		expect(r.days).toHaveLength(7);
		expect(r.from).toBe(day(-6));
		expect(r.days.map((d) => new Date(d.day).getHours())).toEqual([0, 0, 0, 0, 0, 0, 0]);
		expect(r.days.map((d) => new Date(d.day).getDate())).toEqual([22, 23, 24, 25, 26, 27, 28]);
		// 25 October has 25 hours
		expect(r.days[4].day - r.days[3].day).toBe(DAY + HOUR);
		expect(r.days.at(-1)!.partial).toBe(true);
		expect(r.days.slice(0, -1).every((d) => !d.partial)).toBe(true);
		expect(report([], 14).days).toHaveLength(14);
		expect(r.basis).toBe(0);
		expect(basisLabel(r)).toMatch(/žiadne záznamy/);
	});

	it('averages complete days only, with min and max', () => {
		const events = [
			// 26. 10.: 3 feeds, 27. 10.: 5 feeds, today: 1 feed (left out)
			...[2, 8, 14].map((h) => breast(at(-2, h), 10)),
			...[1, 5, 9, 13, 17].map((h) => breast(at(-1, h), 20)),
			breast(at(0, 6), 30)
		];
		const r = report(events);
		expect(r.basis).toBe(2);
		expect(r.feed.perDay).toEqual({ avg: 4, min: 3, max: 5 });
		expect(r.feed.breastMsPerDay).toEqual({ avg: 65 * MIN, min: 30 * MIN, max: 100 * MIN });
		expect(r.feed.bottleMlPerDay).toBeNull();
		expect(r.days.at(-1)!.feeds).toBe(1);
		expect(statText(r.feed.perDay!)).toBe('Ø 4 (3 – 5)');
		expect(basisLabel(r)).toBe(
			'Priemery z 2 celých dní so záznamami, dnešok (do 12:00) je len v tabuľke.'
		);
	});

	it('counts a top-up once and finds the longest gap between feed starts', () => {
		const events = [
			breast(at(-1, 1), 15),
			breast(at(-1, 1, 40), 10), // top-up of the 1:00 feed
			bottle(at(-1, 5), 60),
			bottle(at(-1, 10), 90),
			ev({ type: 'feed', start: at(-1, 11), end: at(-1, 11), data: { kind: 'pump', ml: 100 } })
		];
		const r = report(events);
		expect(r.feed.sessions).toBe(3);
		expect(r.days.at(-2)!.feeds).toBe(3);
		expect(r.feed.longestGap).toEqual({ ms: 5 * HOUR, from: at(-1, 5), to: at(-1, 10) });
		expect(r.feed.avgGapMs).toBe(4.5 * HOUR);
		expect(r.feed.bottleMlPerDay!.avg).toBe(150);
	});

	it('ignores deleted and future entries, counts a running sleep to now', () => {
		const events = [
			{ ...sleep(at(-1, 13), at(-1, 18)), deleted: true },
			sleep(at(-1, 22), at(0, 5)), // 2 h on 27. 10., 5 h today
			sleep(at(0, 9), null), // running: 3 h so far
			breast(at(0, 14), 20) // after now
		];
		const r = report(events);
		expect(r.days.at(-2)!.sleepMs).toBe(2 * HOUR);
		expect(r.days.at(-1)!.sleepMs).toBe(8 * HOUR);
		expect(r.sleep.longest).toEqual({ ms: 7 * HOUR, start: at(-1, 22), running: false });
		expect(r.feed.sessions).toBe(0);
		expect(r.feed.perDay).toBeNull();

		const running = report([sleep(at(0, 2), null)]);
		expect(running.sleep.longest).toEqual({ ms: 10 * HOUR, start: at(0, 2), running: true });
		expect(basisLabel(running)).toBe('Zatiaľ iba dnešok (do 12:00).');
	});

	it('splits night and day sleep by the profile hours', () => {
		const r = report([sleep(at(-1, 1), at(-1, 6)), sleep(at(-1, 13), at(-1, 15))]);
		expect(r.sleep.perDay!.avg).toBe(7 * HOUR);
		expect(r.sleep.nightMs).toBe(5 * HOUR);
		expect(r.sleep.dayMs).toBe(2 * HOUR);
	});

	it('averages diapers and flags the colours Home warns about', () => {
		const events = [
			diaper(at(-2, 3), true, false),
			diaper(at(-2, 6), true, true, 'yellow'),
			diaper(at(-1, 4), true, true, 'pale'),
			diaper(at(-1, 8), true, true, 'yellow'),
			diaper(at(-1, 9), true, false)
		];
		const r = report(events);
		expect(r.diaper.wet).toEqual({ avg: 2.5, min: 2, max: 3 });
		expect(r.diaper.dirty).toEqual({ avg: 1.5, min: 1, max: 2 });
		expect(r.diaper.colors).toEqual([
			{ color: 'pale', count: 1, flagged: true, times: [at(-1, 4)] },
			{ color: 'yellow', count: 2, flagged: false, times: [at(-2, 6), at(-1, 8)] }
		]);
	});

	it('collects growth, temperature, vitamin D and notes in the range', () => {
		const growth = (start: number, data: Record<string, number>) =>
			ev({ type: 'growth', start, end: start, data });
		const events = [
			growth(at(-20, 10), { weightG: 3400 }), // before the range
			growth(at(-6, 10), { weightG: 3600, lengthCm: 52.5 }),
			growth(at(-1, 10), { weightG: 3800, headCm: 36 }),
			ev({ type: 'temp', start: at(-3, 20), end: at(-3, 20), data: { celsius: 37.4 } }),
			ev({ type: 'vitaminD', start: at(-2, 9), end: at(-2, 9) }),
			ev({ type: 'vitaminD', start: at(-1, 9), end: at(-1, 9) }),
			ev({ type: 'note', start: at(-1, 15), end: at(-1, 15), note: ' Spitting up after feeds ' }),
			{ ...breast(at(-1, 16), 10), note: 'Sleepy' },
			ev({ type: 'note', start: at(-12, 15), end: at(-12, 15), note: 'outside' })
		];
		const r = report(events);
		expect(r.growth.inRange).toEqual([
			{ t: at(-6, 10), weightG: 3600, lengthCm: 52.5 },
			{ t: at(-1, 10), weightG: 3800, headCm: 36 }
		]);
		expect(r.growth.latestWeight).toEqual({ t: at(-1, 10), g: 3800 });
		// 200 g in 5 days (one of them 25 h long)
		expect(r.growth.perWeekG).toBeCloseTo((200 / ((5 * DAY + HOUR) / DAY)) * 7);
		expect(r.growth.perWeekSince).toBe(at(-6, 10));
		expect(r.growth.birthWeightG).toBe(3400);
		expect(r.growth.latestLength).toEqual({ t: at(-6, 10), cm: 52.5 });
		expect(r.growth.latestHead).toEqual({ t: at(-1, 10), cm: 36 });
		expect(r.temps).toEqual([{ t: at(-3, 20), celsius: 37.4 }]);
		expect(r.vitaminD.days).toBe(2);
		expect(r.notes).toEqual([
			{ t: at(-1, 15), label: 'Poznámka', text: 'Spitting up after feeds' },
			{ t: at(-1, 16), label: 'Dojčenie', text: 'Sleepy' }
		]);

		const withBirth = buildReport({
			events,
			baby: { ...baby, birthWeightG: 3350 },
			now,
			length: 7
		});
		expect(withBirth.growth.birthWeightG).toBe(3350);
	});
});

describe('pumping and medicines', () => {
	const pump = (start: number, ml: number) =>
		ev({ type: 'feed', start, end: start, data: { kind: 'pump', ml } });
	const med = (start: number, name: string, dose?: string) =>
		ev({ type: 'medicine', start, end: start, data: dose ? { name, dose } : { name } });

	it('keeps pumping out of the feeds and sums it on its own', () => {
		const events = [
			bottle(at(-2, 6), 90),
			pump(at(-2, 7), 60),
			pump(at(-2, 15), 40),
			bottle(at(-1, 6), 100),
			pump(at(-1, 8), 80)
		];
		const r = report(events);
		expect(r.feed.sessions).toBe(2);
		expect(r.feed.perDay).toEqual({ avg: 1, min: 1, max: 1 });
		expect(r.days.at(-2)!.pumpMl).toBe(80);
		expect(r.feed.pump).toEqual({ count: 3, ml: 180 });
		expect(report([bottle(at(-1, 6), 90)]).feed.pump).toBeNull();
		expect(reportText(r, baby)).toContain('• Odsávanie (nie je kŕmenie): 3×, spolu 180 ml');
	});

	it('lists each medicine by name with its times and doses, most given first', () => {
		const events = [
			med(at(-3, 9), 'Kvapky', '5 kvapiek'),
			med(at(-2, 20), 'Sirup'),
			med(at(-1, 9), ' kvapky ', '5 kvapiek'),
			med(at(-12, 9), 'Mimo obdobia')
		];
		const r = report(events);
		expect(r.medicines).toEqual([
			{
				name: 'Kvapky',
				times: [
					{ t: at(-3, 9), dose: '5 kvapiek' },
					{ t: at(-1, 9), dose: '5 kvapiek' }
				]
			},
			{ name: 'Sirup', times: [{ t: at(-2, 20) }] }
		]);
		const text = reportText(r, baby);
		expect(text).toContain('VITAMÍN D A LIEKY');
		expect(text).toContain('• Kvapky: 2× (25. 10. 09:00 5 kvapiek, 27. 10. 09:00 5 kvapiek)');
		expect(text).toContain('• Sirup: 1× (26. 10. 20:00)');
	});
});

describe('reportText', () => {
	it('writes a plain-text summary in Slovak', () => {
		const events = [
			...[1, 4, 7, 10, 13, 16, 19, 22].map((h) => breast(at(-1, h), 15)),
			sleep(at(-1, 23), at(0, 4)),
			diaper(at(-1, 8), true, true, 'red'),
			ev({ type: 'temp', start: at(-1, 20), end: at(-1, 20), data: { celsius: 37.2 } })
		];
		const text = reportText(report(events), baby);
		expect(text).toContain('Správa pre lekára: Adam');
		expect(text).toContain('Dátum narodenia 1. 10. 2026, vek 3 týždne 6 dní');
		expect(text).toContain('Obdobie 22. 10. – 28. 10. 2026 (7 dní)');
		expect(text).toContain('• Kŕmení za deň: Ø 8');
		expect(text).toContain('• Najdlhší odstup: 3 h 00 min (27. 10. 01:00 – 04:00)');
		expect(text).toContain('• Farba stolice: S krvou 1× (27. 10. 08:00)');
		expect(text).toContain('• 27. 10. 20:00: 37,2 °C');
		expect(text).toContain('ut 27. 10.: 8 | 1,0 | 1 | 1');
		expect(text).toContain('st 28. 10. (dnes): 0 | 4,0 | 0 | 0');
		expect(text).toContain('Nie je to lekárska rada');
	});
});

describe('weekly weight gain', () => {
	const w = (k: number, h: number, g: number) => ({ t: at(k, h), g });

	it('is not taken from two weighings on one day', () => {
		// 4 000 g at home, 4 040 g at the doctor's three hours later
		expect(weeklyGain([w(-10, 9, 3800), w(-1, 9, 4000), w(-1, 12, 4040)])).toEqual({
			perWeekG: ((4040 - 3800) / ((at(-1, 12) - at(-10, 9)) / DAY)) * 7,
			since: at(-10, 9),
			gainG: 240,
			days: 9
		});
		expect(weeklyGain([w(-1, 9, 4000), w(-1, 12, 4040)])).toBeNull();
		expect(weeklyGain([w(-2, 9, 4000), w(-1, 12, 4040)])).toBeNull();
		expect(weeklyGain([w(-4, 9, 4000), w(-1, 12, 4040)])?.since).toBe(at(-4, 9));
	});

	it('says a gain per week only from weighings a week apart', () => {
		// 250 g lost in the first four days is not "−438 g a week"
		expect(gainText(weeklyGain([w(-4, 9, 3500), w(0, 9, 3250)])!)).toBe('−250 g za 4 dni');
		// two weeks after the clock change, so the days are 24 h long
		expect(gainText(weeklyGain([w(0, 9, 4000), w(14, 9, 4400)])!)).toBe('+200 g za týždeň');
	});

	it('leaves the report without a gain from same-day weighings', () => {
		const growth = (start: number, weightG: number) =>
			ev({ type: 'growth', start, end: start, data: { weightG } });
		const r = report([growth(at(-1, 9), 4000), growth(at(-1, 12), 4040)]);
		expect(r.growth.perWeekG).toBeNull();
		expect(r.growth.perWeekSince).toBeNull();
		expect(reportText(r, baby)).not.toMatch(/Prírastok/);
	});
});

describe('a report for a baby younger than its length', () => {
	it('starts on the birth day and counts vitamin D over those days only', () => {
		// born 24 October: five days by the 28th, not 14
		const young = { ...baby, birthDate: '2026-10-24' };
		const vit = (k: number) => ev({ type: 'vitaminD', start: at(k, 9), end: at(k, 9) });
		const r = buildReport({ events: [vit(-1), vit(-2)], baby: young, now, length: 14 });
		expect(r.days).toHaveLength(5);
		expect(r.from).toBe(day(-4));
		expect(r.days.every((d) => d.day >= day(-4))).toBe(true);
		expect(vitaminDText(r)).toBe('2 z 5 dní');
		const text = reportText(r, young);
		expect(text).toMatch(/\(5 dní\)/);
		expect(text).toMatch(/Vitamín D: 2 z 5 dní/);
		// no rows for the days before the birth
		expect(text).toMatch(/Obdobie 24\. 10\. – 28\. 10\. 2026/);
		expect(text).not.toMatch(/2[0-3]\. 10\.: bez záznamov/);
	});
});
