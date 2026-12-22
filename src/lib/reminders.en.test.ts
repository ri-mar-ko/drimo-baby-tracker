// The reminder texts in English. The Slovak side is in reminders.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setLang } from './i18n';
import { planReminders, type ReminderInput } from './reminders';

beforeAll(() => setLang('en', 'en-US'));
afterAll(() => setLang('sk'));

const MIN = 60_000;
const t0 = new Date(2026, 9, 29, 10, 0).getTime();

function input(over: Partial<ReminderInput>): ReminderInput {
	return {
		now: t0,
		ageDays: 21,
		feedAnchor: t0,
		maxFeedGapMin: 150,
		weightRegained: true,
		cycleMin: 55,
		sleep: null,
		feed: null,
		...over
	};
}

describe('reminders in English', () => {
	it('names the feed limit and the last feed', () => {
		const [r] = planReminders(input({}));
		expect(r.title).toBe('Feed coming up');
		expect(r.body).toBe('By 12:30 at the latest · last at 10:00');
	});

	it('wakes around the suggested time, within its window', () => {
		const r = planReminders(
			input({ sleep: { id: 's1', start: t0 + 20 * MIN }, now: t0 + 30 * MIN })
		);
		const wake = r.find((x) => x.kind === 'wake')!;
		expect(wake.title).toBe('Wake soon');
		expect(wake.body).toMatch(/^Wake around 12:10 · window \d\d:\d\d–\d\d:\d\d$/);
	});

	it("says the parents' nap cap and morning time", () => {
		const window = { from: t0 + 100 * MIN, to: t0 + 120 * MIN };
		const cap = { target: t0 + 120 * MIN, suggested: t0 + 95 * MIN, window };
		const sleep = { id: 's1', start: t0 };
		const nap = planReminders(
			input({ feedLimit: 'off', sleep, cap: { ...cap, kind: 'nap' } })
		).find((x) => x.kind === 'wake')!;
		expect(nap.body).toBe('Longest nap until 12:00 · window 11:40–12:00');
		const morning = planReminders(
			input({ feedLimit: 'off', sleep, cap: { ...cap, kind: 'morning' } })
		).find((x) => x.kind === 'wake')!;
		expect(morning.body).toBe('Morning wake-up 12:00 · window 11:40–12:00');
	});

	it('asks about a forgotten timer', () => {
		const left = planReminders(
			input({ feed: { id: 'f1', segments: [{ side: 'L', start: t0, end: null }] } })
		)[0];
		expect(left).toMatchObject({
			title: 'Feed still running',
			body: 'Left side since 10:00. Forgot the timer?'
		});
		const right = planReminders(
			input({ feed: { id: 'f1', segments: [{ side: 'R', start: t0, end: null }] } })
		)[0];
		expect(right.body).toBe('Right side since 10:00. Forgot the timer?');
		const paused = planReminders(
			input({ feed: { id: 'f1', segments: [{ side: 'R', start: t0, end: t0 + 12 * MIN }] } })
		)[0];
		expect(paused).toMatchObject({
			title: 'Feed paused',
			body: 'Since 10:12. If you’re done, tap Done.'
		});
		const sleep = planReminders(input({ feedLimit: 'off', sleep: { id: 's1', start: t0 } }))[0];
		expect(sleep).toMatchObject({
			title: 'Sleep still running',
			body: 'Since 10:00. Forgot the timer?'
		});
	});

	it('says when the baby usually falls asleep, and keeps a daily item as the parents named it', () => {
		const [soon] = planReminders(input({ feedLimit: 'off', usualAsleepAt: t0 + 40 * MIN }));
		expect(soon).toMatchObject({
			title: 'Sleep soon',
			body: 'Usually falls asleep around 10:40.'
		});
		const [daily] = planReminders(
			input({ feedLimit: 'off', daily: [{ id: 'a1', name: 'Probiotics', at: t0 + 60 * MIN }] })
		);
		expect(daily).toMatchObject({ title: 'Probiotics', body: 'Not logged yet today.' });
	});
});
