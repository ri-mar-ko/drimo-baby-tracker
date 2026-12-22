import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { addDays, atTime } from '#lib/format.ts';
import { nightEnding } from '#lib/sleepNight.ts';
import type { BabyEvent } from '#lib/types.ts';
import NightCard from './NightCard.svelte';

const day = new Date(2026, 10, 20).getTime();
const sleep = (id: string, start: number, end: number | null) =>
	({
		id,
		type: 'sleep',
		start,
		end,
		data: {},
		createdBy: 'u',
		createdAt: 0,
		updatedAt: 0
	}) as BabyEvent;
const card = (events: BabyEvent[], now: number) =>
	render(NightCard, {
		props: {
			night: nightEnding(events, day, now, 21, 7),
			extra: 'Najdlhší úsek za posledných 3 nocí priemerne 4 h 30 min.',
			compare: null
		}
	}).body;

describe('NightCard', () => {
	it('says the baby still sleeps instead of a wake-up time at now', () => {
		const html = card([sleep('a', atTime(addDays(day, -1), 20, 0), null)], atTime(day, 3, 0));
		expect(html).toMatch(/ešte spí/);
		expect(html).not.toMatch(/prebudil/);
	});

	it('shows the wake-up time once the night is over', () => {
		const html = card(
			[sleep('a', atTime(addDays(day, -1), 20, 0), atTime(day, 6, 10))],
			atTime(day, 9, 0)
		);
		expect(html).toMatch(/prebudil sa/);
		expect(html).toMatch(/06:10/);
	});

	it('says the longest stretch of the last nights under the chart', () => {
		const html = card(
			[sleep('a', atTime(addDays(day, -1), 20, 0), atTime(day, 6, 10))],
			atTime(day, 9, 0)
		);
		expect(html).toMatch(/Najdlhší úsek za posledných 3 nocí priemerne 4 h 30 min\./);
		// the 24-hour total moved to its own tile on the page
		expect(html).not.toMatch(/Za posledných 24 h/);
	});
});
