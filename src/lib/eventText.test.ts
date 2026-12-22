import { describe, expect, it } from 'vitest';
import { eventDetail, eventTitle, hasRange } from './eventText';
import { isFeed, isPump, type BabyEvent } from './types';

const ev = (e: Pick<BabyEvent, 'type' | 'data'>): BabyEvent =>
	({ id: 'x', start: 0, end: 0, createdBy: 'u', createdAt: 0, updatedAt: 0, ...e }) as BabyEvent;

describe('pumping', () => {
	it('is a feed kind but not a feed', () => {
		const pump = ev({ type: 'feed', data: { kind: 'pump', ml: 60 } });
		const bottle = ev({ type: 'feed', data: { kind: 'bottle', ml: 90, milk: 'formula' } });
		expect(isPump(pump)).toBe(true);
		expect(isFeed(pump)).toBe(false);
		expect(isFeed(bottle)).toBe(true);
		expect(isPump(bottle)).toBe(false);
	});

	it('reads the amount and the side when given', () => {
		expect(eventTitle(ev({ type: 'feed', data: { kind: 'pump', ml: 60 } }))).toBe('Odsávanie');
		expect(eventDetail(ev({ type: 'feed', data: { kind: 'pump', ml: 60 } }), 0)).toBe('60 ml');
		expect(eventDetail(ev({ type: 'feed', data: { kind: 'pump', ml: 60, side: 'R' } }), 0)).toBe(
			'60 ml · P'
		);
		expect(
			eventDetail(ev({ type: 'feed', data: { kind: 'pump', ml: 120, side: 'both' } }), 0)
		).toBe('120 ml · Ľ + P');
		expect(hasRange(ev({ type: 'feed', data: { kind: 'pump', ml: 60 } }))).toBe(false);
		expect(hasRange(ev({ type: 'feed', data: { kind: 'breast', segments: [] } }))).toBe(true);
	});
});

describe('medicine', () => {
	it('is titled by its name, with the dose as the detail', () => {
		const e = ev({ type: 'medicine', data: { name: 'Kvapky', dose: '2,5 ml' } });
		expect(eventTitle(e)).toBe('Kvapky');
		expect(eventDetail(e, 0)).toBe('2,5 ml');
		const bare = ev({ type: 'medicine', data: { name: ' ' } });
		expect(eventTitle(bare)).toBe('Lieky');
		expect(eventDetail(bare, 0)).toBe('');
	});
});

describe('growth detail', () => {
	it('names a head circumference, also when it is the only value', () => {
		expect(eventDetail(ev({ type: 'growth', data: { headCm: 38.5 } }), 0)).toBe('hlava 38,5 cm');
		const g = new Intl.NumberFormat('sk-SK').format(4200);
		expect(
			eventDetail(ev({ type: 'growth', data: { weightG: 4200, lengthCm: 55, headCm: 38 } }), 0)
		).toBe(`${g} g · 55 cm · hlava 38 cm`);
	});
});

describe('breastfeed detail under a minute', () => {
	const at = (s: number) => new Date(2026, 10, 7, 10, 0, s).getTime();
	const feed = (end: number | null) =>
		({
			id: 'f',
			type: 'feed',
			start: at(5),
			end,
			createdBy: 'u',
			createdAt: 0,
			updatedAt: 0,
			data: { kind: 'breast', segments: [{ side: 'L', start: at(5), end }] }
		}) as BabyEvent;

	it('has no trailing separator while running in the first minute', () => {
		expect(eventDetail(feed(null), at(30))).toBe('prebieha · Ľ 0 min');
	});

	it('still names the side of a feed under a minute', () => {
		expect(eventDetail(feed(at(40)), at(50))).toBe('Ľ 0 min');
	});
});
