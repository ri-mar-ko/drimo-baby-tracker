// Pure helpers for combining local and remote events (two parents, offline).
import type { BabyEvent } from './types';

/**
 * A finished breastfeed whose last side still runs: "Done" saves only `end`,
 * so a side the other phone switched to meanwhile stays open on the server.
 * It ends with the feed.
 */
export function closeSegments(e: BabyEvent): BabyEvent {
	if (e.type !== 'feed' || e.data.kind !== 'breast' || e.end === null) return e;
	if (e.data.segments.every((s) => s.end !== null)) return e;
	const end = e.end;
	return {
		...e,
		data: {
			...e.data,
			segments: e.data.segments.map((s) =>
				s.end === null ? { ...s, end: Math.max(s.start, end) } : s
			)
		}
	};
}

const TYPES = new Set<string>([
	'sleep',
	'feed',
	'diaper',
	'tummy',
	'vitaminD',
	'bath',
	'temp',
	'growth',
	'note',
	'medicine',
	'meal',
	'visit'
]);
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

/**
 * Whether something that arrived from the server can be shown at all. One
 * entry of the wrong shape (a newer app's entry type, a hand-made document)
 * must not take the whole list down with it.
 */
export function isEntry(raw: unknown): raw is BabyEvent {
	const e = raw as Record<string, unknown> | null;
	if (typeof e !== 'object' || e === null) return false;
	if (typeof e.id !== 'string' || e.id === '' || !TYPES.has(e.type as string)) return false;
	if (!num(e.start) || !(e.end === null || num(e.end)) || !num(e.updatedAt)) return false;
	const data = e.data as Record<string, unknown> | null;
	if (typeof data !== 'object' || data === null) return false;
	if (e.type !== 'feed') return true;
	if (data.kind === 'bottle' || data.kind === 'pump') return true;
	return (
		data.kind === 'breast' &&
		Array.isArray(data.segments) &&
		data.segments.every((s) => typeof s === 'object' && s !== null && num(s.start))
	);
}

/**
 * Upsert by id; the newer `updatedAt` wins (last writer wins per entry).
 * What isn't an entry is left out.
 */
export function mergeEvents(existing: BabyEvent[], incoming: BabyEvent[]): BabyEvent[] {
	// A Map: an id like "constructor" would be found on a plain object.
	const byId = new Map<string, number>();
	existing.forEach((e, i) => byId.set(e.id, i));
	const next = [...existing];
	for (const raw of incoming) {
		if (!isEntry(raw)) continue;
		const e = closeSegments(raw);
		const i = byId.get(e.id);
		if (i === undefined) {
			byId.set(e.id, next.length);
			next.push(e);
		} else if (e.updatedAt >= next[i].updatedAt) {
			next[i] = e;
		}
	}
	return next;
}

/**
 * If both parents started the same kind of timer (e.g. both tapped ▶ sleep
 * while offline), keep the earliest one. Returns the ids of *my* losing timers
 * so only their author removes them; every device converges on the same one.
 */
export function duplicateTimers(events: BabyEvent[], me: string): string[] {
	const out: string[] = [];
	for (const type of ['sleep', 'feed', 'tummy'] as const) {
		const running = events
			.filter((e) => e.type === type && e.end === null && !e.deleted)
			.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
		for (const loser of running.slice(1)) if (loser.createdBy === me) out.push(loser.id);
	}
	return out;
}

/** The profile keys to write: changed or added ones, and removed ones. */
export interface ProfilePatch {
	set: Record<string, unknown>;
	remove: string[];
}

/** JSON with sorted keys, so two copies compare equal whatever their key order. */
function canonical(v: unknown): string {
	if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
	if (v && typeof v === 'object')
		return `{${Object.keys(v)
			.sort()
			.map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`)
			.join(',')}}`;
	return JSON.stringify(v);
}

/**
 * What changed in the profile since `base`, the last copy known to be on the
 * server. Writing only these keys keeps a change the other parent made
 * meanwhile, which a whole-profile write from a stale phone would undo.
 * `undefined` counts as removed, as it does in Firestore.
 */
export function profilePatch(base: object, next: object): ProfilePatch {
	const a = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
	const b = JSON.parse(JSON.stringify(next)) as Record<string, unknown>;
	const set: Record<string, unknown> = {};
	for (const k of Object.keys(b)) if (canonical(a[k]) !== canonical(b[k])) set[k] = b[k];
	return { set, remove: Object.keys(a).filter((k) => !(k in b)) };
}
