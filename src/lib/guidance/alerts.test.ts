import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN, isoDate, startOfDay, time } from '../format';
import type { BabyEvent } from '../types';
import { alerts, type AlertInput } from './alerts';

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
): BabyEvent => ({
	...base(start),
	type: 'diaper',
	data: { wet, dirty, color }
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

const ids = (i: AlertInput) => alerts(i).map((a) => a.id.split('-').slice(0, -1).join('-') || a.id);

describe('alerts', () => {
	it('stays quiet when nothing is logged', () => {
		expect(alerts(input())).toEqual([]);
	});

	it('flags fever under 3 months as urgent', () => {
		const temp: BabyEvent = { ...base(now - HOUR), type: 'temp', data: { celsius: 38.2 } };
		const a = alerts(input({ events: [temp] }));
		expect(a[0].level).toBe('urgent');
		expect(a[0].title).toContain('38,2');
	});

	it('flags pale stool', () => {
		expect(ids(input({ events: [diaper(now - HOUR, false, true, 'pale')] }))).toContain('pale');
	});

	it('flags black stool after the first days, not meconium in them', () => {
		const black = [diaper(now - HOUR, false, true, 'meconium')];
		expect(ids(input({ events: black, ageDays: 20 }))).toContain('black');
		expect(ids(input({ events: black, ageDays: 3 }))).not.toContain('black');
	});

	it('waits 8 h without a wet diaper under 3 months and 12 h after', () => {
		const dry = [diaper(now - 9 * HOUR, true, false)];
		expect(ids(input({ events: dry, ageDays: 20 }))).toContain('no-wet');
		expect(ids(input({ events: dry, ageDays: 120 }))).not.toContain('no-wet');
		const longer = [diaper(now - 13 * HOUR, true, false)];
		expect(ids(input({ events: longer, ageDays: 120 }))).toContain('no-wet');
	});

	it('asks about birth weight at 3 and 6 weeks when nothing confirms it', () => {
		const at = (ageDays: number, weightRegained = false) =>
			alerts(input({ ageDays, weightRegained })).map((a) => a.id);
		expect(at(20)).toEqual([]);
		expect(at(21)).toEqual(['ask-weight-21']);
		expect(at(45)).toEqual(['ask-weight-42']);
		expect(at(45, true)).toEqual([]);
	});

	it('warns when yesterday had fewer wet diapers than the minimum', () => {
		const y = startOfDay(now) - DAY;
		const events = [1, 2, 3].map((h) => diaper(y + h * 3 * HOUR, true, true));
		events.push(diaper(now - HOUR, true, true));
		expect(ids(input({ events }))).toContain('wet-yesterday');
	});

	it('does not warn about yesterday when nothing was logged yesterday', () => {
		expect(ids(input({ events: [diaper(now - HOUR, true, true)] }))).not.toContain('wet-yesterday');
	});

	it('warns after 24 h without a dirty diaper in the first weeks', () => {
		const events = [diaper(now - 30 * HOUR, true, true), diaper(now - 2 * HOUR, true, false)];
		expect(ids(input({ events }))).toContain('no-dirty');
		expect(ids(input({ events, ageDays: 60 }))).not.toContain('no-dirty');
	});

	it('words the diaper alerts for a girl and for a boy', () => {
		const events = [diaper(now - 30 * HOUR, true, true), diaper(now - 9 * HOUR, true, false)];
		const text = (sex?: 'm' | 'f') =>
			alerts(input({ events, sex }))
				.map((a) => `${a.title} ${a.text}`)
				.join(' ');
		expect(text('f')).toContain('Nekakala ');
		expect(text('f')).toContain('dlhšie suchá, ponúkni prsník a sleduj ju.');
		expect(text('m')).toContain('Nekakal ');
		expect(text('m')).toContain('dlhšie suchý, ponúkni prsník a sleduj ho.');
		expect(text()).toBe(text('m'));
	});

	it('notes an overdue feed only while awake', () => {
		const late = { lastFeedStart: now - 200 * MIN };
		expect(alerts(input(late)).some((a) => a.id.startsWith('late'))).toBe(true);
		expect(alerts(input({ ...late, sleeping: true })).some((a) => a.id.startsWith('late'))).toBe(
			false
		);
	});

	it('suggests confirming birth weight once it is regained', () => {
		const w = (start: number, g: number): BabyEvent => ({
			...base(start),
			type: 'growth',
			data: { weightG: g }
		});
		const events = [w(now - 10 * DAY, 3400), w(now - DAY, 3450)];
		expect(ids(input({ events, weightRegained: false }))).toContain('regained');
	});

	describe('fever', () => {
		const temp = (start: number, celsius: number): BabyEvent => ({
			...base(start),
			type: 'temp',
			data: { celsius }
		});
		const fever = (events: BabyEvent[], ageDays = 20) =>
			alerts(input({ events, ageDays })).find((a) => a.id.startsWith('fever'));

		it('shows the highest reading of the last 24 h and its time, in any order', () => {
			const events = [temp(now - 18 * HOUR, 38.1), temp(now - 2 * HOUR, 39.4)];
			for (const list of [events, events.toReversed()]) {
				const a = fever(list)!;
				expect(a.level).toBe('urgent');
				expect(a.title).toContain('39,4');
				expect(a.title).toContain(time(now - 2 * HOUR));
			}
		});

		it('keeps the alert after a later normal reading under 3 months', () => {
			const events = [temp(now - 10 * HOUR, 38.4), temp(now - HOUR, 36.8)];
			for (const list of [events, events.toReversed()]) {
				const a = fever(list)!;
				expect(a.level).toBe('urgent');
				expect(a.title).toContain('38,4');
				expect(a.title).toContain(time(now - 10 * HOUR));
				expect(a.text).toMatch(/^Najvyššie meranie za 24 h\. U bábätka do 3 mesiacov/);
			}
		});

		it('names the day of a reading from yesterday', () => {
			const at = startOfDay(now) - 2 * HOUR; // 22:00 yesterday, within 24 h
			expect(fever([temp(at, 38.3)])!.title).toContain(`včera o ${time(at)}`);
		});

		it('forgets a reading older than 24 h', () => {
			expect(fever([temp(now - 25 * HOUR, 39)])).toBeUndefined();
		});
	});

	describe('birth weight', () => {
		const w = (start: number, g: number): BabyEvent => ({
			...base(start),
			type: 'growth',
			data: { weightG: g }
		});

		it('does not call a weighing older than 14 days proof of being under birth weight', () => {
			// Weighed on day 3 at 3200 g, now 40 days old: ask instead.
			const events = [w(now - 37 * DAY, 3200)];
			const got = ids(input({ events, ageDays: 40, weightRegained: false, birthWeightG: 3450 }));
			expect(got).not.toContain('not-regained');
			expect(got).toContain('ask-weight');
		});

		it('still says under birth weight after a recent weighing', () => {
			const events = [w(now - 3 * DAY, 3200)];
			const got = ids(input({ events, ageDays: 20, weightRegained: false, birthWeightG: 3450 }));
			expect(got).toContain('not-regained');
			expect(got).not.toContain('ask-weight');
		});

		it('asks, not states, when the first weighing stands in for the birth weight', () => {
			const events = [w(now - 10 * DAY, 3400), w(now - DAY, 3450)];
			const a = alerts(input({ events, weightRegained: false })).find((x) =>
				x.id.startsWith('regained')
			)!;
			expect(a.title).toBe('Je už späť na pôrodnej váhe?');
			expect(`${a.title} ${a.text}`).not.toMatch(/Späť na pôrodnej váhe(?!\?)/);
		});

		it('reads the weighings in time order, whatever order they come in', () => {
			const events = [w(now - DAY, 3200), w(now - 10 * DAY, 3400)];
			expect(ids(input({ events, weightRegained: false }))).toContain('not-regained');
		});
	});

	describe('diapers and logging gaps', () => {
		const y = startOfDay(now) - DAY;

		it('does not count wet diapers for a family that logs only poops', () => {
			const events = [diaper(y + 9 * HOUR, false, true), diaper(y + 15 * HOUR, false, true)];
			expect(ids(input({ events }))).not.toContain('wet-yesterday');
		});

		it('still warns when wet diapers are logged but yesterday had few', () => {
			const events = [
				diaper(y - 10 * HOUR, true, false),
				diaper(y + 9 * HOUR, false, true),
				diaper(y + 15 * HOUR, false, true)
			];
			expect(ids(input({ events }))).toContain('wet-yesterday');
		});

		it('counts yesterday by the calendar on the morning after a 25 h day', () => {
			// 2026-10-25 had 25 hours; 00:30 that day is yesterday on the 26th.
			const now26 = new Date(2026, 9, 26, 10).getTime();
			const events = [0.5, 4, 8, 12, 16, 20].map((h) =>
				diaper(new Date(2026, 9, 25).getTime() + h * HOUR + (h > 2 ? HOUR : 0), true, false)
			);
			expect(new Date(events[0].start).getDate()).toBe(25);
			const got = alerts(input({ events, now: now26, birthDate: '2026-10-01' })).map((a) => a.id);
			expect(got.some((id) => id.startsWith('wet-yesterday'))).toBe(false);
		});

		// Local times: the night hours are local.
		const at = (d: number, h: number, m = 0) => new Date(2026, 9, 29 + d, h, m).getTime();
		const sleep = (start: number, end: number | null): BabyEvent => ({
			...base(start),
			end,
			type: 'sleep',
			data: {}
		});
		const noWet = (events: BabyEvent[], t: number, sleeping = false) =>
			alerts(input({ events, now: t, birthDate: '2026-09-29', sleeping })).some((a) =>
				a.id.startsWith('no-wet')
			);

		it('stays quiet about wet diapers while a night sleep runs', () => {
			const wet = diaper(at(-1, 21), true, false);
			expect(noWet([wet], at(0, 6))).toBe(true);
			expect(noWet([wet, sleep(at(-1, 21, 30), null)], at(0, 6), true)).toBe(false);
		});

		it('does not count the night sleep into the dry stretch', () => {
			const wet = diaper(at(-1, 21), true, false);
			const night = sleep(at(-1, 21, 30), at(0, 5, 30));
			expect(noWet([wet, night], at(0, 6))).toBe(false);
			// Awake and dry long enough apart from the night: 0:30 + 7:31.
			expect(noWet([wet, night], at(0, 13, 1))).toBe(true);
			// A day nap is not a night: it still counts.
			const nap = sleep(at(0, 9), at(0, 14));
			expect(noWet([diaper(at(0, 6), true, false), nap], at(0, 14, 30))).toBe(true);
		});
	});

	it('stops watching for poop on day 42, as the stage notice says', () => {
		const events = [diaper(now - 30 * HOUR, true, true), diaper(now - 2 * HOUR, true, false)];
		expect(ids(input({ events, ageDays: 41 }))).toContain('no-dirty');
		expect(ids(input({ events, ageDays: 42 }))).not.toContain('no-dirty');
	});
});
