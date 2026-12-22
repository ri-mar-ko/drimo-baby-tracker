// Entry titles and detail lines in English. The Slovak side is in eventText.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventDetail, eventTitle } from './eventText';
import { setLang } from './i18n';
import type { BabyEvent } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

const at = (m: number, s = 0) => new Date(2026, 10, 7, 10, m, s).getTime();
const ev = (e: Partial<BabyEvent> & Pick<BabyEvent, 'type' | 'data'>): BabyEvent =>
	({ id: 'x', start: 0, end: 0, createdBy: 'u', createdAt: 0, updatedAt: 0, ...e }) as BabyEvent;

describe('entry titles in English', () => {
	it('names feeds, diapers, a visit and an unnamed medicine', () => {
		expect(eventTitle(ev({ type: 'feed', data: { kind: 'breast', segments: [] } }))).toBe(
			'Nursing'
		);
		expect(eventTitle(ev({ type: 'feed', data: { kind: 'pump', ml: 60 } }))).toBe('Pumping');
		expect(eventTitle(ev({ type: 'diaper', data: { wet: true, dirty: true } }))).toBe('Both');
		expect(eventTitle(ev({ type: 'diaper', data: { wet: false, dirty: true } }))).toBe('Dirty');
		expect(eventTitle(ev({ type: 'visit', data: {} }))).toBe('Doctor visit');
		expect(eventTitle(ev({ type: 'medicine', data: { name: ' ' } }))).toBe('Medicine');
		expect(eventTitle(ev({ type: 'tummy', data: {} }))).toBe('Tummy time');
	});
});

describe('entry details in English', () => {
	it('marks a running timer as ongoing', () => {
		const sleep = ev({ type: 'sleep', start: at(0), end: null, data: {} });
		expect(eventDetail(sleep, at(5))).toBe('ongoing · 5 min');
		const feed = ev({
			type: 'feed',
			start: at(0, 5),
			end: null,
			data: { kind: 'breast', segments: [{ side: 'L', start: at(0, 5), end: null }] }
		});
		expect(eventDetail(feed, at(0, 30))).toBe('ongoing · L 0 min');
		const tummy = ev({ type: 'tummy', start: at(0), end: null, data: {} });
		expect(eventDetail(tummy, at(3))).toBe('ongoing · 3 min');
	});

	it('shows sides, milk and amounts', () => {
		expect(
			eventDetail(ev({ type: 'feed', data: { kind: 'pump', ml: 120, side: 'both' } }), 0)
		).toBe('120 ml · L + R');
		expect(
			eventDetail(ev({ type: 'feed', data: { kind: 'bottle', ml: 90, milk: 'breast' } }), 0)
		).toBe('90 ml · Breast milk');
		expect(
			eventDetail(ev({ type: 'diaper', data: { wet: true, dirty: true, color: 'red' } }), 0)
		).toBe('With blood');
	});

	it('writes numbers with a decimal point and a thousands comma', () => {
		expect(eventDetail(ev({ type: 'temp', data: { celsius: 37.25 } }), 0)).toBe('37.3 °C');
		expect(eventDetail(ev({ type: 'temp', data: { celsius: 37 } }), 0)).toBe('37.0 °C');
		expect(
			eventDetail(ev({ type: 'growth', data: { weightG: 4200, lengthCm: 54.5, headCm: 38 } }), 0)
		).toBe('4,200 g · 54.5 cm · head 38 cm');
		expect(eventDetail(ev({ type: 'visit', data: { weightG: 5100, lengthCm: 58.2 } }), 0)).toBe(
			'5,100 g · 58.2 cm'
		);
	});

	it('marks a new food', () => {
		expect(
			eventDetail(
				ev({ type: 'meal', data: { foods: 'Carrot', firstTime: true, reaction: 'liked it' } }),
				0
			)
		).toBe('Carrot · new food · liked it');
	});
});
