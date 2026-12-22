import { describe, expect, it } from 'vitest';
import { suggest, type SuggestInput } from './suggest';

const MIN = 60_000;
const t0 = Date.UTC(2026, 9, 29, 10, 0);

function input(over: Partial<SuggestInput>): SuggestInput {
	return {
		ageDays: 21,
		now: t0,
		lastFeedStart: t0,
		sleepStart: null,
		lastWake: null,
		maxFeedGapMin: 150,
		weightRegained: true,
		...over
	};
}

describe('suggest', () => {
	it('uses the user feed gap from the last feed start', () => {
		const s = suggest(input({}));
		expect(s.latest).toBe(t0 + 150 * MIN);
		expect(s.mustWake).toBe(false);
	});

	it('clamps the gap to 3 h for newborns under 14 days', () => {
		const s = suggest(input({ ageDays: 5, maxFeedGapMin: 240 }));
		expect(s.gapMin).toBe(180);
		expect(s.mustWake).toBe(true);
	});

	it('clamps the gap until birth weight is regained', () => {
		const s = suggest(input({ ageDays: 30, maxFeedGapMin: 240, weightRegained: false }));
		expect(s.gapMin).toBe(180);
	});

	it('suggests the end of the last full sleep cycle before the deadline', () => {
		// 21 days old -> 55 min cycles, counted from sleep onset. Fed at 10:00,
		// asleep 10:30, deadline 12:30: 2 full cycles fit -> wake around 12:20.
		const s = suggest(input({ sleepStart: t0 + 30 * MIN, now: t0 + 60 * MIN }));
		expect(s.sleep?.cycleMin).toBe(55);
		expect(s.sleep?.cyclesPlanned).toBe(2);
		expect(s.sleep?.suggested).toBe(t0 + 140 * MIN);
		// ±10 min window, clipped so it never passes the feed deadline (12:30).
		expect(s.sleep?.window).toEqual({ from: t0 + 130 * MIN, to: t0 + 150 * MIN });
		expect(s.sleep?.cyclesDone).toBe(0);
	});

	it('falls back to the deadline when no full cycle fits', () => {
		const s = suggest(input({ sleepStart: t0 + 120 * MIN, now: t0 + 125 * MIN }));
		expect(s.sleep?.suggested).toBe(t0 + 150 * MIN);
	});

	it('never gives a backwards window for a sleep started after the deadline', () => {
		// Fed 10:00, 150 min limit: deadline 12:30. Asleep 12:35.
		const s = suggest(input({ sleepStart: t0 + 155 * MIN, now: t0 + 160 * MIN }));
		expect(s.latest).toBe(t0 + 150 * MIN);
		expect(s.sleep!.window.from).toBeLessThanOrEqual(s.sleep!.window.to);
		// Already past the limit when it fell asleep: wake at once.
		expect(s.sleep!.suggested).toBe(t0 + 155 * MIN);
		expect(s.sleep!.window).toEqual({ from: t0 + 155 * MIN, to: t0 + 155 * MIN });
		expect(s.sleep!.suggested).toBe(s.sleep!.recommended);
	});

	it('gives a wake-window hint only while awake', () => {
		const awake = suggest(input({ lastWake: t0 }));
		expect(awake.nextSleep).toEqual({ from: t0 + 30 * MIN, to: t0 + 60 * MIN });
		const asleep = suggest(input({ sleepStart: t0, lastWake: t0 - 60 * MIN }));
		expect(asleep.nextSleep).toBeNull();
	});

	describe('picked wake cycle', () => {
		const pick = (wakeCycle?: number) =>
			suggest({
				ageDays: 21,
				now: t0,
				lastFeedStart: t0,
				sleepStart: t0,
				lastWake: null,
				maxFeedGapMin: 180,
				weightRegained: true,
				cycleMin: 55,
				wakeCycle
			}).sleep!;

		it('wakes at the picked cycle and keeps the recommendation', () => {
			expect(pick().wakeCycle).toBe(3);
			const s = pick(2);
			expect(s.wakeCycle).toBe(2);
			expect(s.suggested).toBe(t0 + 110 * MIN);
			expect(s.recommended).toBe(pick().suggested);
			expect(s.window).toEqual({ from: t0 + 100 * MIN, to: t0 + 120 * MIN });
		});

		it('ignores a cycle past the limit', () => {
			expect(pick(4).wakeCycle).toBe(3);
			expect(pick(4).suggested).toBe(pick().recommended);
		});
	});

	describe('feed limit modes', () => {
		// Local times, as the night hours are local.
		const at = (h: number, m = 0) => new Date(2026, 9, 29, h, m).getTime();
		const asleep = (over: Partial<SuggestInput>) =>
			suggest(input({ ageDays: 60, nightStartHour: 21, nightEndHour: 7, ...over }));

		it('has no deadline and no wake time when the limit is off', () => {
			const s = asleep({
				feedLimit: 'off',
				lastFeedStart: at(10),
				sleepStart: at(10, 30),
				now: at(11)
			});
			expect(s.limit).toBe('off');
			expect(s.latest).toBeNull();
			expect(s.sleep).toBeNull();
		});

		it('daytime only: applies to a sleep started in the day', () => {
			const s = asleep({
				feedLimit: 'day',
				lastFeedStart: at(10),
				sleepStart: at(10, 30),
				now: at(11)
			});
			expect(s.limit).toBe('own');
			expect(s.latest).toBe(at(12, 30));
			expect(s.sleep).not.toBeNull();
		});

		it('daytime only: leaves the night alone', () => {
			const s = asleep({
				feedLimit: 'day',
				lastFeedStart: at(21),
				sleepStart: at(21, 30),
				now: at(22)
			});
			expect(s.limit).toBe('off');
			expect(s.latest).toBeNull();
			expect(s.sleep).toBeNull();
		});

		it('daytime only: a sleep started before the night keeps the day limit', () => {
			// Fed 19:30, asleep 20:00, night from 21: the limit 22:00 still counts.
			const s = asleep({
				feedLimit: 'day',
				lastFeedStart: at(19, 30),
				sleepStart: at(20),
				now: at(21, 30)
			});
			expect(s.limit).toBe('own');
			expect(s.latest).toBe(at(22));
			expect(s.sleep).not.toBeNull();
		});

		it('keeps the newborn limit whatever is chosen', () => {
			const s = asleep({
				ageDays: 30,
				weightRegained: false,
				feedLimit: 'off',
				lastFeedStart: at(19, 30),
				sleepStart: at(20),
				now: at(21)
			});
			expect(s.limit).toBe('required');
			expect(s.latest).toBe(at(22));
			expect(s.sleep).not.toBeNull();
		});

		it('is the old behaviour when nothing is chosen', () => {
			expect(suggest(input({})).limit).toBe('own');
		});
	});

	describe('night gap', () => {
		// Local times, like the night hours themselves.
		const at = (h: number, m = 0) => new Date(2026, 10, 11, h, m).getTime();
		const night = { maxFeedGapNightMin: 240, nightStartHour: 18, nightEndHour: 7 };
		const day = { maxFeedGapMin: 180 };

		it('awake: a feed started in the day has the day gap', () => {
			const s = suggest(input({ lastFeedStart: at(17), now: at(17, 30), ...day, ...night }));
			expect(s.latest).toBe(at(20));
			expect(s.gapMin).toBe(180);
		});

		it('awake: a feed started in the night has the night gap', () => {
			const s = suggest(input({ lastFeedStart: at(2), now: at(2, 30), ...day, ...night }));
			expect(s.latest).toBe(at(6));
			expect(s.gapMin).toBe(240);
		});

		it('a sleep started before the night keeps the day gap past the night start', () => {
			// Fed 16:55, asleep 17:23, night from 18: limit 19:55, not 20:55.
			const s = suggest(
				input({
					lastFeedStart: at(16, 55),
					sleepStart: at(17, 23),
					now: at(18, 30),
					...day,
					...night
				})
			);
			expect(s.latest).toBe(at(19, 55));
			expect(s.sleep).not.toBeNull();
		});

		it('a sleep started in the night has the night gap, also after a daytime feed', () => {
			const s = suggest(
				input({
					lastFeedStart: at(17, 40),
					sleepStart: at(18, 10),
					now: at(19),
					...day,
					...night
				})
			);
			expect(s.latest).toBe(at(21, 40));
			// 55 min cycles from 18:10: three fit before 21:40.
			expect(s.sleep?.suggested).toBe(at(18, 10) + 3 * 55 * MIN);
		});

		it('a sleep started after the night ends is back on the day gap', () => {
			const s = suggest(
				input({ lastFeedStart: at(6, 40), sleepStart: at(7, 10), now: at(8), ...day, ...night })
			);
			expect(s.latest).toBe(at(9, 40));
		});

		it('is clamped to 3 h while the newborn limit applies', () => {
			const s = suggest(
				input({ lastFeedStart: at(23), now: at(23), weightRegained: false, ...day, ...night })
			);
			expect(s.gapMin).toBe(180);
			expect(s.limit).toBe('required');
		});

		it('does not matter with a daytime-only limit', () => {
			const s = suggest(
				input({ lastFeedStart: at(22), now: at(22), feedLimit: 'day', ...day, ...night })
			);
			expect(s.latest).toBeNull();
		});
	});
});
