import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { HOUR } from '../format';
import { buildReport } from '../report';
import type { BabyEvent, BabyProfile } from '../types';
import ReportView from './ReportView.svelte';

const now = new Date(2026, 10, 20, 12, 0).getTime();
const baby = {
	name: 'Ema',
	birthDate: '2026-10-01',
	nightStartHour: 21,
	nightEndHour: 7
} as BabyProfile;
const ev = (type: BabyEvent['type'], start: number, data: object, extra = {}) =>
	({
		id: `${type}${start}`,
		type,
		start,
		end: start,
		data,
		createdBy: 'm',
		createdAt: 0,
		updatedAt: 0,
		...extra
	}) as BabyEvent;
const events = [
	ev('diaper', now - 26 * HOUR, { wet: true, dirty: false }),
	ev('sleep', now - 30 * HOUR, {}, { end: now - 28 * HOUR }),
	ev('note', now - 27 * HOUR, {}, { note: 'prvý riadok\ndruhý riadok' })
];
const r = buildReport({ events, baby, now, length: 7 });
const html = (topics?: ('feed' | 'sleep' | 'diaper' | 'growth' | 'notes')[]) =>
	render(ReportView, { props: { r, baby, topics } }).body;

describe('ReportView, Po dňoch', () => {
	it('has every column for the whole report', () => {
		const body = html();
		for (const col of ['Kŕmenia', 'Spánok h', 'Mokré', 'Pokakané']) expect(body).toContain(col);
	});

	it('leaves out the columns of topics a shared link does not include', () => {
		const body = html(['sleep']);
		expect(body).toContain('Spánok h');
		for (const col of ['>Kŕmenia<', '>Mokré<', '>Pokakané<']) expect(body).not.toContain(col);
		expect(body).toContain('colspan="1"');
	});

	it('has no day table when none of its topics is shared', () => {
		expect(html(['growth'])).not.toContain('Po dňoch');
	});

	it('keeps the line breaks of a note', () => {
		expect(html()).toMatch(/whitespace-pre-line[^>]*>prvý riadok\ndruhý riadok/);
	});
});
