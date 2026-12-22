import { describe, expect, it } from 'vitest';
import { feedSessions } from './feedSessions';

const MIN = 60_000;
const t0 = Date.UTC(2026, 9, 29, 15, 0);
const at = (min: number) => ({ start: t0 + min * MIN });

describe('feedSessions', () => {
	it('treats a top-up within an hour of the start as the same session', () => {
		// 15:00-15:30 both sides, 16:00 one more side
		const s = feedSessions([at(0), at(60)]);
		expect(s).toHaveLength(1);
		expect(s[0].start).toBe(t0);
	});

	it('starts a new session after more than an hour', () => {
		expect(feedSessions([at(0), at(61)]).map((x) => x.start)).toEqual([t0, t0 + 61 * MIN]);
	});

	it('does not chain top-ups during cluster feeding', () => {
		// every 45 min: 15:00 + 15:45 together, 16:30 + 17:15 together
		const s = feedSessions([at(0), at(45), at(90), at(135)]);
		expect(s.map((x) => x.feeds.length)).toEqual([2, 2]);
	});

	it('accepts feeds newest first', () => {
		expect(feedSessions([at(150), at(30), at(0)]).map((x) => x.start)).toEqual([
			t0,
			t0 + 150 * MIN
		]);
	});
});
