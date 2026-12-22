import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { addDays, atTime } from '#lib/format.ts';
import type { BabyEvent } from '#lib/types.ts';
import TypeTimeline from './TypeTimeline.svelte';

const day = new Date(2026, 10, 20).getTime();
let n = 0;
const ev = (e: Partial<BabyEvent> & Pick<BabyEvent, 'type' | 'start' | 'end'>): BabyEvent =>
	({ id: `t${n++}`, data: {}, createdBy: 'u', createdAt: 0, updatedAt: 0, ...e }) as BabyEvent;

const draw = (type: 'sleep' | 'diaper', events: BabyEvent[], d = day) =>
	render(TypeTimeline, {
		props: { type, day: d, events, now: atTime(d, 12, 0), nightStartHour: 21, nightEndHour: 7 }
	}).body;
const buttons = (html: string) => html.match(/<button/g)?.length ?? 0;

describe('TypeTimeline', () => {
	it('draws only the day’s own entries, nothing from earlier days at 00:00', () => {
		const html = draw('sleep', [
			ev({
				type: 'sleep',
				start: atTime(addDays(day, -3), 13, 0),
				end: atTime(addDays(day, -3), 14, 0)
			}),
			ev({
				type: 'sleep',
				start: atTime(addDays(day, -1), 13, 0),
				end: atTime(addDays(day, -1), 14, 0)
			}),
			// ends exactly at midnight: nothing of it on this day
			ev({ type: 'sleep', start: atTime(addDays(day, -1), 21, 0), end: day }),
			ev({ type: 'sleep', start: atTime(day, 9, 0), end: atTime(day, 10, 0) })
		]);
		expect(buttons(html)).toBe(1);
		expect(html).not.toMatch(/left: 0%/);
	});

	it('keeps a sleep from last night that runs into the morning', () => {
		const html = draw('sleep', [
			ev({ type: 'sleep', start: atTime(addDays(day, -1), 22, 0), end: atTime(day, 6, 0) })
		]);
		expect(buttons(html)).toBe(1);
	});

	it('leaves out diapers from other days', () => {
		const diaper = (start: number) =>
			ev({ type: 'diaper', start, end: start, data: { wet: true, dirty: false } });
		const html = draw('diaper', [
			diaper(atTime(addDays(day, -1), 23, 0)),
			diaper(atTime(day, 8, 0))
		]);
		expect(buttons(html)).toBe(1);
	});

	it('places a time by the clock on the 23-hour day', () => {
		// 28 March 2027: 06:00 sits at a quarter of the strip, as the axis shows
		const spring = new Date(2027, 2, 28).getTime();
		const html = draw(
			'sleep',
			[ev({ type: 'sleep', start: atTime(spring, 6, 0), end: atTime(spring, 7, 0) })],
			spring
		);
		expect(html.match(/<button[^>]*>/)?.[0]).toMatch(/left: 25%/);
	});
});
