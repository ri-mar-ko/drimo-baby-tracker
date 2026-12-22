// The stage plan in English. The Slovak side is in stages.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { stageLines, stages } from './stages';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

/** The text of the lines, without their topics. */
const lines = (...args: Parameters<typeof stageLines>) => stageLines(...args).map((l) => l.text);

describe('stages in English', () => {
	it('names each stage, its ages and its news, read when asked for', () => {
		expect(stages.map((s) => s.name)).toEqual([
			'Newborn',
			'Back to birth weight',
			'First longer stretches',
			'Sleep matures',
			'Daily rhythm',
			'Solids begin',
			'Meals and naps',
			'Toddler'
		]);
		expect(stages[0].range).toBe('until back to birth weight');
		expect(stages[2].range).toBe('6 weeks – 3 months');
		expect(stages[0].news).toBe('');
		for (const s of stages.slice(1)) expect(s.news.length).toBeGreaterThan(20);
		// the words follow the language, the table stays the same
		setLang('sk');
		expect(stages[0].name).toBe('Novorodenec');
		setLang('en', 'en-US');
		expect(stages[0].name).toBe('Newborn');
	});

	it('the newborn lines, with the 4 h note and the pediatrician', () => {
		expect(lines(0)).toEqual([
			'8–12× a day, wake after 3 h at the latest',
			'14–17 h per 24 h, wake at night too',
			'Mayo Clinic: wake mainly when more than 4 h have passed since a feed; discuss a longer gap with your pediatrician',
			'Sleep cycle ~55 min, awake time 30–60 min, as a guide'
		]);
		expect(stageLines(0).map((l) => l.topic)).toEqual(['feed', 'sleep', 'tip', 'cycle']);
	});

	it('later stages: the typical gap, and no he or she', () => {
		expect(lines(1, 'f')[0]).toBe('8–12× a day, typical gap 2–3 h');
		expect(lines(1, 'f')[1]).toBe(
			'14–17 h per 24 h, guidance says no need to wake the baby at night'
		);
		expect(lines(1, 'm')[1]).toBe(lines(1, 'f')[1]);
		expect(lines(1, undefined, 'formula')[0]).toBe('6–7× a day, typical gap 3–4 h');
		expect(lines(2)).toContain('Once the baby starts to roll, stop swaddling');
		expect(lines(5)).toContain('Around 6 months solids are added; nursing goes on');
	});

	it('the toddler', () => {
		expect(lines(stages.length - 1)).toEqual([
			'Family meals, nursing as you choose',
			'11–14 h per 24 h, with daytime sleep',
			'Awake time 3–4 h, as a guide'
		]);
	});
});
