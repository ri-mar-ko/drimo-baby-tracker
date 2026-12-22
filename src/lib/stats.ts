import { addDays, atTime, MIN, spanMin } from './format';
import { feedSessions } from './guidance/feedSessions';
import type { BabyEvent, BreastSegment, EventOf, Ms } from './types';

export function overlap(s: Ms, e: Ms, a: Ms, b: Ms): number {
	return Math.max(0, Math.min(e, b) - Math.max(s, a));
}

export function segmentMs(segments: BreastSegment[], side: 'L' | 'R' | null, now: Ms): number {
	return segments
		.filter((s) => side === null || s.side === side)
		.reduce((sum, s) => sum + ((s.end ?? now) - s.start), 0);
}

/** Breastfeed minutes for display: each segment in clock minutes, so the sides add up to the total. */
export function segmentMin(segments: BreastSegment[], side: 'L' | 'R' | null, now: Ms): number {
	return segments
		.filter((s) => side === null || s.side === side)
		.reduce((sum, s) => sum + spanMin(s.start, s.end ?? now), 0);
}

export interface DaySummary {
	sleepMs: number;
	nightSleepMs: number;
	daySleepMs: number;
	longestSleepMs: number;
	feeds: number;
	breastMs: number;
	bottleMl: number;
	/** Pumped milk; pumping is not a feed. */
	pumpMl: number;
	avgFeedGapMs: number | null;
	diapers: number;
	wet: number;
	dirty: number;
	tummyMs: number;
	vitaminD: boolean;
}

/** Tummy time on the baby's tummy: from start to end, without the pauses. */
export function tummyMs(e: EventOf<'tummy'>, now: Ms): Ms {
	const end = e.data.pausedAt ?? e.end ?? now;
	return Math.max(0, end - e.start - (e.data.pausedMs ?? 0));
}

export function daySummary(
	events: BabyEvent[],
	dayStart: Ms,
	now: Ms,
	nightStartHour = 21,
	nightEndHour = 7
): DaySummary {
	const dayEnd = addDays(dayStart, 1);
	// By the clock: on a day with a clock change 21:00 is not 21 h after midnight.
	const nightA: [Ms, Ms] = [dayStart, atTime(dayStart, nightEndHour, 0)];
	const nightB: [Ms, Ms] = [atTime(dayStart, nightStartHour, 0), dayEnd];
	const inDay = (t: Ms) => t >= dayStart && t < dayEnd;
	const s: DaySummary = {
		sleepMs: 0,
		nightSleepMs: 0,
		daySleepMs: 0,
		longestSleepMs: 0,
		feeds: 0,
		breastMs: 0,
		bottleMl: 0,
		pumpMl: 0,
		avgFeedGapMs: null,
		diapers: 0,
		wet: 0,
		dirty: 0,
		tummyMs: 0,
		vitaminD: false
	};
	// Every feed start, also outside the day: a top-up just after midnight belongs
	// to the session that began before it, not to the new day.
	const feedStartsAll: Ms[] = [];

	for (const e of events) {
		if (e.deleted) continue;
		const end = e.end ?? now;
		switch (e.type) {
			case 'sleep': {
				const ms = overlap(e.start, end, dayStart, dayEnd);
				const night = overlap(e.start, end, ...nightA) + overlap(e.start, end, ...nightB);
				s.sleepMs += ms;
				s.nightSleepMs += night;
				if (inDay(e.start)) s.longestSleepMs = Math.max(s.longestSleepMs, end - e.start);
				break;
			}
			case 'feed':
				if (e.data.kind !== 'pump') feedStartsAll.push(e.start);
				if (!inDay(e.start)) break;
				if (e.data.kind === 'pump') {
					s.pumpMl += e.data.ml;
					break;
				}
				// Clock minutes, as the journal row shows the feed, so the day adds up to its rows.
				if (e.data.kind === 'breast') s.breastMs += segmentMin(e.data.segments, null, now) * MIN;
				if (e.data.kind === 'bottle') s.bottleMl += e.data.ml;
				break;
			case 'diaper':
				if (!inDay(e.start)) break;
				s.diapers++;
				if (e.data.wet) s.wet++;
				if (e.data.dirty) s.dirty++;
				break;
			case 'tummy':
				s.tummyMs += Math.max(
					0,
					overlap(e.start, e.data.pausedAt ?? end, dayStart, dayEnd) - (e.data.pausedMs ?? 0)
				);
				break;
			case 'vitaminD':
				if (inDay(e.start)) s.vitaminD = true;
				break;
		}
	}
	s.daySleepMs = s.sleepMs - s.nightSleepMs;
	// Top-ups count with their feeding session, not as extra feeds.
	const feedStarts = feedSessions(feedStartsAll.map((start) => ({ start })))
		.map((x) => x.start)
		.filter(inDay);
	s.feeds = feedStarts.length;
	if (feedStarts.length > 1) {
		s.avgFeedGapMs = (feedStarts.at(-1)! - feedStarts[0]) / (feedStarts.length - 1);
	}
	return s;
}
