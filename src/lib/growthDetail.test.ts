import { describe, expect, it } from 'vitest';
import { addDays, atTime, startOfDay } from './format';
import { growthStory, growthTile, lastPair, percentileExplained, pointsOf } from './growthDetail';
import { curve } from './guidance/who';
import type { EventOf } from './types';

// Well clear of a clock change.
const birth = startOfDay(new Date(2026, 10, 2, 12).getTime());
const at = (day: number, h = 9) => atTime(addDays(birth, day), h, 0);
let n = 0;
const growth = (
	t: number,
	data: { weightG?: number; lengthCm?: number; headCm?: number }
): EventOf<'growth'> => ({
	id: `g${n++}`,
	type: 'growth',
	start: t,
	end: t,
	data,
	createdBy: 'u',
	createdAt: t,
	updatedAt: t
});
/** Intl groups thousands with a no-break space. */
const plain = (x: string) => x.replace(/\s/g, ' ');
const input = (entries: EventOf<'growth'>[], extra = {}) => ({
	sex: 'm' as const,
	birth,
	kind: 'weight' as const,
	points: pointsOf(entries, 'weight'),
	birthWeightG: 3500,
	ageDays: 60,
	...extra
});

describe('growth: the last pair of measurements', () => {
	it('two weighings on one day are not a gain; length needs only another day', () => {
		const same = [growth(at(30, 9), { weightG: 4000 }), growth(at(30, 12), { weightG: 4040 })];
		expect(lastPair('weight', pointsOf(same, 'weight'))).toBe(null);
		const cm = [growth(at(29), { lengthCm: 54 }), growth(at(30), { lengthCm: 54.5 })];
		expect(lastPair('length', pointsOf(cm, 'length'))?.days).toBe(1);
	});
});

describe('growth story', () => {
	it('says the change with its span, the percentile then and now, and the gain since birth', () => {
		const entries = [growth(at(30), { weightG: 4500 }), growth(at(44), { weightG: 5000 })];
		const story = growthStory(input(entries))!;
		expect(story.hint).toBe('2. 12. → 16. 12.');
		expect(story.band.map((b) => b.label)).toEqual(['percentil WHO', 'za 14 dní', 'od narodenia']);
		expect(story.band[1].value).toBe('+500 g');
		expect(plain(story.band[2].value)).toBe('+1 500 g');
		expect(story.band[0].value).toMatch(/^\d+\. → \d+\.$/);
		expect(story.lines[0]).toBe('To je asi +250 g za týždeň.');
		// the WHO median over the same fourteen days, to ten grams
		const typical =
			Math.round((curve('m', 'weight', 50, 44)! - curve('m', 'weight', 50, 30)!) / 10) * 10;
		expect(story.lines[1]).toBe(`Stredná krivka WHO za rovnaký čas stúpne asi o ${typical} g.`);
	});

	it('four days apart: the change as measured, no weekly rate made of it', () => {
		const entries = [growth(at(30), { weightG: 4500 }), growth(at(34), { weightG: 4600 })];
		const story = growthStory(input(entries))!;
		expect(story.band[1]).toEqual({ label: 'za 4 dni', value: '+100 g' });
		expect(story.lines.some((l) => l.includes('za týždeň'))).toBe(false);
	});

	it('the first days: the lowest weight against the birth weight, and when it was back', () => {
		const entries = [
			growth(at(3), { weightG: 3250 }),
			growth(at(8), { weightG: 3400 }),
			growth(at(12), { weightG: 3550 })
		];
		const story = growthStory(input(entries, { ageDays: 13 }))!;
		const lines = story.lines.map(plain);
		expect(lines).toContain('Najnižšia váha 3 250 g (4. deň), 7,1 % pod pôrodnou.');
		expect(lines).toContain('Pôrodnú váhu dobehol najneskôr 13. deň.');
		// the verb follows the baby's sex
		expect(growthStory(input(entries, { ageDays: 13, sex: 'f' }))!.lines).toContain(
			'Pôrodnú váhu dobehla najneskôr 13. deň.'
		);
		// at two months it is history
		expect(growthStory(input(entries))!.lines.some((l) => l.includes('Najnižšia'))).toBe(false);
	});

	it('one measurement has no story; without the sex there is no percentile and no WHO line', () => {
		expect(growthStory(input([growth(at(30), { weightG: 4500 })]))).toBe(null);
		const entries = [growth(at(30), { weightG: 4500 }), growth(at(44), { weightG: 5000 })];
		const story = growthStory(input(entries, { sex: undefined }))!;
		expect(story.band.map((b) => b.label)).toEqual(['za 14 dní', 'od narodenia']);
		expect(story.lines).toEqual(['To je asi +250 g za týždeň.']);
	});

	it('length: centimetres, and two numbers in the band', () => {
		const entries = [growth(at(30), { lengthCm: 54 }), growth(at(60), { lengthCm: 57.5 })];
		const story = growthStory(
			input(entries, { kind: 'length', points: pointsOf(entries, 'length') })
		)!;
		expect(story.band.length).toBe(2);
		expect(story.band[1]).toEqual({ label: 'za 30 dní', value: '+3,5 cm' });
	});
});

describe('growth tile', () => {
	it('the latest value with its date, the percentile and the change', () => {
		const entries = [growth(at(30), { headCm: 37 }), growth(at(60), { headCm: 39.5 })];
		const tile = growthTile({ sex: 'm', birth, kind: 'head', points: pointsOf(entries, 'head') });
		expect(tile.label).toBe('Obvod hlavy · 1. 1.');
		expect(tile.value).toBe('39,5 cm');
		expect(tile.sub).toMatch(/percentil/);
		expect(tile.delta).toBe('+2,5 cm za 30 dní');
		expect(growthTile({ sex: 'm', birth, kind: 'length', points: [] })).toEqual({
			label: 'Dĺžka',
			value: '—',
			sub: 'zatiaľ nemerané'
		});
	});
});

describe('what a percentile means', () => {
	it('says it with the number on the screen and the measure it is about', () => {
		expect(percentileExplained('weight', 'm', 35.2)[0]).toBe(
			'35. percentil: zo 100 chlapcov rovnakého veku ich asi 35 váži menej a 65 viac.'
		);
		expect(percentileExplained('length', 'f', 60)[0]).toBe(
			'60. percentil: zo 100 dievčat rovnakého veku ich asi 60 je kratších a 40 dlhších.'
		);
		// the tails have no "0 of 100"
		expect(percentileExplained('head', 'm', 0.2)[0]).toBe(
			'Zo 100 chlapcov rovnakého veku má menší obvod hlavy menej ako jeden.'
		);
	});
});
