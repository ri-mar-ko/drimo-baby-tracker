import { describe, expect, it } from 'vitest';
import { planReminders, type ReminderInput } from './reminders';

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

describe('planReminders', () => {
	it('reminds of the feed limit while awake', () => {
		const r = planReminders(input({}));
		expect(r).toHaveLength(1);
		expect(r[0]).toMatchObject({ kind: 'feed', at: t0 + 150 * MIN });
		expect(r[0].body).toBe('Najneskôr o 12:30 · posledné o 10:00');
	});

	it('adds the suggested wake while asleep', () => {
		const sleep = { id: 's1', start: t0 + 20 * MIN };
		const r = planReminders(input({ sleep, now: t0 + 30 * MIN }));
		// 130 min to the limit fit two 55 min cycles: wake at 10:20 + 110 min.
		const wake = r.find((x) => x.kind === 'wake');
		expect(wake).toMatchObject({ at: t0 + 130 * MIN, key: `wake:s1:${t0 + 130 * MIN}` });
		expect(r.find((x) => x.kind === 'feed')).toBeDefined();
	});

	it('reminds at the picked cycle', () => {
		const sleep = { id: 's1', start: t0, wakeCycle: 1 };
		const wake = planReminders(input({ sleep })).find((r) => r.kind === 'wake');
		expect(wake?.at).toBe(t0 + 55 * MIN);
	});

	it('keeps the wake key stable as the sleep goes on', () => {
		const sleep = { id: 's1', start: t0 + 20 * MIN };
		const a = planReminders(input({ sleep, now: t0 + 30 * MIN }));
		const b = planReminders(input({ sleep, now: t0 + 100 * MIN }));
		expect(b).toEqual(a);
	});

	it('skips the wake when it falls on the limit', () => {
		const sleep = { id: 's1', start: t0 + 120 * MIN };
		const r = planReminders(input({ sleep }));
		expect(r.map((x) => x.kind)).toEqual(['timer', 'feed']);
	});

	it('has nothing to say before the first feed', () => {
		expect(planReminders(input({ feedAnchor: null }))).toEqual([]);
	});

	it('nudges about a side running for long while feeding', () => {
		const feed = { id: 'f1', segments: [{ side: 'L' as const, start: t0, end: null }] };
		const r = planReminders(input({ feed }));
		expect(r).toEqual([expect.objectContaining({ kind: 'timer', at: t0 + 45 * MIN })]);
		expect(r[0].body).toContain('Ľavý prs od 10:00');
	});

	it('nudges about a paused feed', () => {
		const feed = {
			id: 'f1',
			segments: [{ side: 'R' as const, start: t0, end: t0 + 12 * MIN }]
		};
		const r = planReminders(input({ feed }));
		expect(r).toEqual([
			expect.objectContaining({
				kind: 'timer',
				at: t0 + 27 * MIN,
				key: `timer:f1:${t0 + 12 * MIN}`
			})
		]);
	});

	it('reminds of a sleep timer nobody stopped: a nap after 4 h, a night after 14 h', () => {
		const nap = planReminders(input({ feedLimit: 'off', sleep: { id: 's1', start: t0 } }));
		expect(nap).toHaveLength(1);
		expect(nap[0]).toMatchObject({ kind: 'timer', at: t0 + 240 * MIN, title: 'Spánok stále beží' });
		const night = planReminders(
			input({ feedLimit: 'off', sleep: { id: 's1', start: t0, night: true } })
		);
		expect(night[0].at).toBe(t0 + 14 * 60 * MIN);
	});

	it("wakes for the parents' nap cap when no feed limit applies", () => {
		const cap = {
			kind: 'nap' as const,
			target: t0 + 120 * MIN,
			suggested: t0 + 95 * MIN,
			window: { from: t0 + 100 * MIN, to: t0 + 120 * MIN }
		};
		const r = planReminders(input({ feedLimit: 'off', sleep: { id: 's1', start: t0 }, cap }));
		expect(r.find((x) => x.kind === 'wake')).toMatchObject({ at: t0 + 95 * MIN });
		// With a feed limit the limit's own wake time is the one that counts.
		const limited = planReminders(input({ sleep: { id: 's1', start: t0 }, cap }));
		expect(limited.filter((x) => x.kind === 'wake')).toHaveLength(1);
		expect(limited.find((x) => x.kind === 'wake')!.at).not.toBe(t0 + 95 * MIN);
	});

	it('reminds of the usual time to fall asleep only while awake and ahead', () => {
		const soon = planReminders(input({ feedLimit: 'off', usualAsleepAt: t0 + 40 * MIN }));
		expect(soon).toEqual([expect.objectContaining({ kind: 'soon', at: t0 + 40 * MIN })]);
		expect(planReminders(input({ feedLimit: 'off', usualAsleepAt: t0 - MIN }))).toEqual([]);
	});

	it('writes every reminder in each language, for the phones that read another one', () => {
		const sleep = { id: 's1', start: t0 };
		const r = planReminders(input({ sleep, now: t0 + 30 * MIN }));
		for (const x of r) expect(x.texts?.sk).toEqual({ title: x.title, body: x.body });
		const feed = r.find((x) => x.kind === 'feed')!;
		expect(feed.texts?.en).toEqual({
			title: 'Feed coming up',
			body: 'By 12:30 at the latest · last at 10:00'
		});
		// The phone's own language is back afterwards.
		expect(planReminders(input({}))[0].title).toBe('Blíži sa kŕmenie');
	});
});
