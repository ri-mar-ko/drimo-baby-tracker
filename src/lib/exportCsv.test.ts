import { describe, expect, it } from 'vitest';
import { FORMER_MEMBER, eventsCsv } from './exportCsv';
import type { BabyEvent } from './types';

const base = { id: 'x', end: null, createdBy: 'm', createdAt: 0, updatedAt: 0 };
const rowOf = (e: BabyEvent, who: (id: string) => string = () => 'Peter') =>
	eventsCsv([e], who).split('\r\n')[1];

describe('eventsCsv', () => {
	it('writes a BOM, quoted semicolon columns and local times', () => {
		const note = {
			...base,
			type: 'note',
			start: new Date(2026, 9, 30, 0, 13).getTime(),
			data: {},
			note: 'povedal "ahoj"'
		} as unknown as BabyEvent;
		const [head, row] = eventsCsv([note], (id) => (id === 'm' ? 'Peter' : '')).split('\r\n');
		// The columns and their order are the same as in earlier exports.
		expect(head).toBe('\uFEFF"typ";"zaciatok";"koniec";"detail";"poznamka";"zapisal"');
		expect(row).toBe('"Poznámka";"30.10.2026 00:13";"";"";"povedal ""ahoj""";"Peter"');
	});

	it('writes a medicine with its name and dose in the detail', () => {
		const at = new Date(2026, 10, 2, 8, 5).getTime();
		const med = {
			...base,
			type: 'medicine',
			start: at,
			end: at,
			data: { name: 'Kvapky', dose: '2,5 ml' }
		} as BabyEvent;
		expect(rowOf(med)).toBe(
			'"Lieky";"02.11.2026 08:05";"02.11.2026 08:05";"Kvapky · 2,5 ml";"";"Peter"'
		);
	});

	it('writes a breastfeed as minutes per side, not as JSON with epoch numbers', () => {
		const at = new Date(2026, 10, 2, 8, 0).getTime();
		const min = 60_000;
		const feed = {
			...base,
			type: 'feed',
			start: at,
			end: at + 15 * min,
			data: {
				kind: 'breast',
				segments: [
					{ side: 'L', start: at, end: at + 10 * min },
					{ side: 'R', start: at + 10 * min, end: at + 15 * min }
				]
			}
		} as BabyEvent;
		expect(rowOf(feed)).toBe(
			'"Kŕmenie";"02.11.2026 08:00";"02.11.2026 08:15";"Dojčenie · Ľ 10 min · P 5 min";"";"Peter"'
		);
	});

	it('uses Slovak type names and a readable diaper and weighing', () => {
		const at = new Date(2026, 10, 2, 8, 0).getTime();
		const diaper = {
			...base,
			type: 'diaper',
			start: at,
			end: at,
			data: { wet: true, dirty: true, color: 'yellow' }
		} as BabyEvent;
		expect(rowOf(diaper)).toMatch(/^"Plienka";.*;"Cikanie a kakanie · Žltá";/);
		const vitamin = { ...base, type: 'vitaminD', start: at, end: at, data: {} } as BabyEvent;
		expect(rowOf(vitamin).startsWith('"Vitamín D";')).toBe(true);
		const growth = {
			...base,
			type: 'growth',
			start: at,
			end: at,
			data: { weightG: 4200, lengthCm: 54.5, headCm: 37 }
		} as BabyEvent;
		expect(rowOf(growth)).toContain('"4\u00a0200 g · 54,5 cm · hlava 37 cm"');
	});

	it('keeps notes and names that start like a formula from being run', () => {
		const at = new Date(2026, 10, 2, 8, 0).getTime();
		const cells = ['=1+1', '+420', '-5 g po kŕmení', '@SUM(A1)'].map(
			(note) =>
				rowOf({ ...base, type: 'note', start: at, data: {}, note } as unknown as BabyEvent).split(
					';'
				)[4]
		);
		expect(cells).toEqual(['"\'=1+1"', '"\'+420"', '"\'-5 g po kŕmení"', '"\'@SUM(A1)"']);
		const med = {
			...base,
			type: 'medicine',
			start: at,
			end: at,
			data: { name: '=HYPERLINK("x")' }
		} as BabyEvent;
		expect(
			rowOf(med, () => '-Peter')
				.split(';')
				.slice(3)
		).toEqual(['"\'=HYPERLINK(""x"")"', '""', '"\'-Peter"']);
	});

	it('names a removed member instead of leaving the author blank', () => {
		const at = new Date(2026, 10, 2, 8, 0).getTime();
		const bath = { ...base, type: 'bath', start: at, end: at, data: {} } as BabyEvent;
		expect(rowOf(bath, () => '').endsWith(`"${FORMER_MEMBER()}"`)).toBe(true);
	});
});
