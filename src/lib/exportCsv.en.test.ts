// The CSV export in English. The Slovak side is in exportCsv.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FORMER_MEMBER, eventsCsv } from './exportCsv';
import { setLang } from './i18n';
import type { BabyEvent } from './types';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

const base = { id: 'x', end: null, createdBy: 'm', createdAt: 0, updatedAt: 0 };
const rowOf = (e: BabyEvent, who: (id: string) => string = () => 'Sam') =>
	eventsCsv([e], who).split('\r\n')[1];

describe('eventsCsv in English', () => {
	it('names the columns and writes the date as an English spreadsheet reads it', () => {
		const note = {
			...base,
			type: 'note',
			start: new Date(2026, 9, 30, 0, 13).getTime(),
			data: {},
			note: 'said "hi"'
		} as unknown as BabyEvent;
		const [head, row] = eventsCsv([note], () => 'Sam').split('\r\n');
		expect(head).toBe('\uFEFF"type","start","end","detail","note","logged by"');
		expect(row).toBe('"Note","10/30/2026 00:13","","","said ""hi""","Sam"');
	});

	it('puts the day first outside the US', () => {
		setLang('en', 'en-GB');
		const at = new Date(2026, 10, 2, 8, 5).getTime();
		const bath = { ...base, type: 'bath', start: at, end: at, data: {} } as BabyEvent;
		expect(rowOf(bath)).toBe('"Bath","02/11/2026 08:05","02/11/2026 08:05","","","Sam"');
		setLang('en', 'en-US');
	});

	it('spells out a diaper that was both, and a breastfeed per side', () => {
		const at = new Date(2026, 10, 2, 8, 0).getTime();
		const diaper = {
			...base,
			type: 'diaper',
			start: at,
			end: at,
			data: { wet: true, dirty: true, color: 'yellow' }
		} as BabyEvent;
		expect(rowOf(diaper)).toMatch(/^"Diaper",.*,"Wet and dirty · Yellow",/);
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
		expect(rowOf(feed)).toContain(
			'"Feeding","11/02/2026 08:00","11/02/2026 08:15","Nursing · L 10 min · R 5 min"'
		);
	});

	it('names a removed member', () => {
		const at = new Date(2026, 10, 2, 8, 0).getTime();
		const bath = { ...base, type: 'bath', start: at, end: at, data: {} } as BabyEvent;
		expect(FORMER_MEMBER()).toBe('removed member');
		expect(rowOf(bath, () => '').endsWith('"removed member"')).toBe(true);
	});
});
