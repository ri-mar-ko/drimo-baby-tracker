import type { Ms } from '#lib/types.ts';
import { TOP_UP_WITHIN_MIN } from './tables';

const MIN = 60_000;

export interface FeedSession<T> {
	start: Ms;
	feeds: T[];
}

/**
 * Group feeds (any order) into feeding sessions: a feed that starts within
 * TOP_UP_WITHIN_MIN of the current session's start is a top-up of it.
 * Measured from the session start, never chained from top-up to top-up, so
 * cluster feeding every 45 min still splits into sessions.
 */
export function feedSessions<T extends { start: Ms }>(feeds: T[]): FeedSession<T>[] {
	const out: FeedSession<T>[] = [];
	for (const f of feeds.toSorted((a, b) => a.start - b.start)) {
		const cur = out.at(-1);
		if (cur && f.start - cur.start <= TOP_UP_WITHIN_MIN * MIN) cur.feeds.push(f);
		else out.push({ start: f.start, feeds: [f] });
	}
	return out;
}
