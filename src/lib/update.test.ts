import { describe, expect, it } from 'vitest';
import { canUpdateQuietly, holdUpdates, updatesHeld } from './update';

const moment = { inApp: true, busy: false, hidden: false, touched: false };

describe('canUpdateQuietly', () => {
	it('updates right after opening, before anyone touched the app', () => {
		expect(canUpdateQuietly(moment)).toBe(true);
	});

	it('waits for the pill once the app is in use', () => {
		expect(canUpdateQuietly({ ...moment, touched: true })).toBe(false);
	});

	it('updates when the app goes to the background', () => {
		expect(canUpdateQuietly({ ...moment, touched: true, hidden: true })).toBe(true);
	});

	it('never while something would be lost', () => {
		expect(canUpdateQuietly({ ...moment, busy: true })).toBe(false);
		expect(canUpdateQuietly({ ...moment, busy: true, hidden: true })).toBe(false);
	});

	it('never during sign-in or setup', () => {
		expect(canUpdateQuietly({ ...moment, inApp: false })).toBe(false);
		expect(canUpdateQuietly({ ...moment, inApp: false, hidden: true })).toBe(false);
	});
});

describe('holdUpdates', () => {
	it('holds until every hold is let go, each once', () => {
		expect(updatesHeld()).toBe(false);
		const a = holdUpdates();
		const b = holdUpdates();
		a();
		a();
		expect(updatesHeld()).toBe(true);
		b();
		expect(updatesHeld()).toBe(false);
	});
});
