// The nudges on Home in English. The Slovak side is in alerts.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN, isoDate, startOfDay } from '../format';
import { setLang } from '../i18n';
import type { BabyEvent } from '../types';
import { alerts, type AlertInput } from './alerts';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

const now = startOfDay(Date.UTC(2026, 9, 29)) + 15 * HOUR;
let n = 0;
const base = (start: number) => ({
	id: `e${n++}`,
	start,
	end: start,
	createdBy: 'u',
	createdAt: start,
	updatedAt: start
});
const diaper = (
	start: number,
	wet: boolean,
	dirty: boolean,
	color?: 'pale' | 'red' | 'meconium'
): BabyEvent => ({ ...base(start), type: 'diaper', data: { wet, dirty, color } });
const temp = (start: number, celsius: number): BabyEvent => ({
	...base(start),
	type: 'temp',
	data: { celsius }
});
const weight = (start: number, weightG: number): BabyEvent => ({
	...base(start),
	type: 'growth',
	data: { weightG }
});

function input(over: Partial<AlertInput> & { ageDays?: number } = {}): AlertInput {
	const { ageDays = 20, ...rest } = over;
	return {
		events: [],
		now,
		birthDate: isoDate(now - ageDays * DAY),
		weightRegained: true,
		lastFeedStart: now - 60 * MIN,
		feedGapMin: 150,
		sleeping: false,
		...rest
	};
}
const find = (i: AlertInput, id: string) => alerts(i).find((a) => a.id.startsWith(id));

describe('alerts in English', () => {
	it('fever: the reading, when, and what to do by age', () => {
		const t = startOfDay(now) + 14 * HOUR;
		const young = find(input({ events: [temp(t, 38.2)] }), 'fever')!;
		expect(young.title).toBe('Temperature 38.2 °C at 14:00');
		expect(young.text).toBe(
			'For a baby under 3 months, a temperature of 38 °C or more is a reason to call the doctor or emergency services right away.'
		);
		const lower = find(input({ events: [temp(t - HOUR, 38.5), temp(t, 37.4)] }), 'fever')!;
		expect(lower.title).toBe('Temperature 38.5 °C at 13:00');
		expect(lower.text).toMatch(/^Highest reading in 24 h\. For a baby under 3 months/);
		const older = find(input({ events: [temp(now - 20 * HOUR, 38)], ageDays: 120 }), 'fever')!;
		expect(older.title).toBe('Temperature 38.0 °C yesterday at 19:00');
		expect(older.text).toBe(
			'Watch how the baby is doing and offer fluids. If you’re worried, call your pediatrician.'
		);
	});

	it('stool colors', () => {
		const at = now - HOUR;
		expect(find(input({ events: [diaper(at, false, true, 'pale')] }), 'pale')).toMatchObject({
			title: 'Pale or white stool',
			text: 'It may be linked to the liver. Call your pediatrician today.'
		});
		expect(find(input({ events: [diaper(at, false, true, 'red')] }), 'blood')?.title).toBe(
			'Blood in stool'
		);
		expect(find(input({ events: [diaper(at, false, true, 'meconium')] }), 'black')?.title).toBe(
			'Black stool after the first days'
		);
	});

	it('wet diapers: yesterday below the minimum, and a long dry stretch', () => {
		const y = startOfDay(now) - DAY;
		const events = [diaper(y + 8 * HOUR, true, false), diaper(y + 12 * HOUR, true, true)];
		expect(find(input({ events, sex: 'f' }), 'wet-yesterday')).toMatchObject({
			title: 'Fewer wet diapers yesterday',
			text: '2× logged, the usual is at least 6×. If it goes on, or the baby is sleepy and isn’t drinking much, check with your pediatrician.'
		});
		const dry = [diaper(now - 9 * HOUR, true, false)];
		expect(find(input({ events: dry }), 'no-wet')).toMatchObject({
			title: 'Last wet diaper 9 h 00 min ago',
			text: 'A wet diaper every few hours is typical. If there’s no wet diaper for longer, offer the breast and keep an eye on the baby.'
		});
		expect(find(input({ events: dry, feedingType: 'formula' }), 'no-wet')?.text).toMatch(
			/offer a feed and keep an eye on the baby\.$/
		);
	});

	it('no poop, and a late feed', () => {
		const events = [diaper(now - 30 * HOUR, true, true), diaper(now - HOUR, true, false)];
		expect(find(input({ events, sex: 'f' }), 'no-dirty')).toMatchObject({
			title: 'No poop for 30 h 00 min',
			text: 'In the first weeks at least 2× a day is typical. If it goes on, check with your pediatrician.'
		});
		expect(find(input({ lastFeedStart: now - 4 * HOUR }), 'late')).toMatchObject({
			title: 'Feed 1 h 30 min late',
			text: 'More time has passed since the start of the last feed than your limit.'
		});
	});

	it('birth weight: a question, still under it, and asking after three weeks', () => {
		const two = [weight(now - 10 * DAY, 3300), weight(now - DAY, 3500)];
		expect(find(input({ events: two, weightRegained: false }), 'regained')).toMatchObject({
			title: 'Back to birth weight yet?',
			text: 'The latest weigh-in is above the first one, but the app doesn’t know the birth weight. Enter it in the baby’s profile and talk it over with your pediatrician.'
		});
		const under = [weight(now - DAY, 3400)];
		expect(
			find(input({ events: under, weightRegained: false, birthWeightG: 3500 }), 'not-regained')
		).toMatchObject({
			title: 'Still under birth weight',
			text: 'It’s usually regained within 2 weeks. Bring it up with your pediatrician at the next checkup.'
		});
		const ask = (sex?: 'm' | 'f') =>
			find(input({ ageDays: 21, weightRegained: false, sex }), 'ask-weight')!;
		expect(ask('f').title).toBe('Back to birth weight yet?');
		expect(ask('f').text).toMatch(
			/^Until the app knows the baby is back to birth weight, the 3 h limit holds at night too\./
		);
		expect(ask('m').text).toBe(ask('f').text);
	});
});
