// Backup and restore: one JSON file with every entry and the baby's profile.
// It is the way to move a family between setups and to get entries back.
//
// The file is read as untrusted input: everything in it is checked and only
// known fields are kept, because it ends up in the family's data.
import type {
	BabyEvent,
	BabyProfile,
	DailyItem,
	EventType,
	FeedLimit,
	FeedingType,
	Member,
	Ms,
	PooColor,
	Sex
} from './types';

export const BACKUP_FORMAT = 'drimo-backup';
/** Raised when the file's shape changes in a way an older app can't read. */
export const BACKUP_VERSION = 1;

export interface Backup {
	format: typeof BACKUP_FORMAT;
	version: number;
	exportedAt: Ms;
	baby: BabyProfile;
	/** Who logged the entries, so a restore can put their names back. */
	members: { id: string; name: string }[];
	/** Finished entries that aren't deleted, oldest first. */
	events: BabyEvent[];
}

export function makeBackup(
	events: readonly BabyEvent[],
	baby: BabyProfile,
	members: readonly Member[],
	now: Ms
): Backup {
	return {
		format: BACKUP_FORMAT,
		version: BACKUP_VERSION,
		exportedAt: now,
		baby,
		members: members.map((m) => ({ id: m.id, name: m.name })),
		// A timer that is running now would run on for weeks after a restore.
		events: events.filter((e) => !e.deleted && e.end !== null).toSorted((a, b) => a.start - b.start)
	};
}

// --- Reading a file ----------------------------------------------------------

export type ReadResult =
	| {
			ok: true;
			backup: Backup;
			/** Entries in the file that couldn't be read. */ unreadable: number;
	  }
	| { ok: false; reason: 'notBackup' | 'newer' };

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const optNum = (v: unknown) => v === undefined || isNum(v);
const optStr = (v: unknown, max: number) => v === undefined || isStr(v, max);
const optBool = (v: unknown) => v === undefined || typeof v === 'boolean';
/** An id as the app makes them, which is also safe as a Firestore document id. */
const isId = (v: unknown): v is string =>
	typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) && !/^__.*__$/.test(v);

const TEXT = 2000;
const TYPES: EventType[] = [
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
];
const COLORS: PooColor[] = ['meconium', 'green', 'yellow', 'brown', 'pale', 'red'];

/** Keeps the known fields of `raw` that `check` accepts; null when one is wrong. */
function pick(raw: Raw, checks: Record<string, (v: unknown) => boolean>): Raw | null {
	const out: Raw = {};
	for (const [key, check] of Object.entries(checks)) {
		const v = raw[key];
		if (!check(v)) return null;
		if (v !== undefined) out[key] = v;
	}
	return out;
}

function readData(type: EventType, raw: Raw, end: Ms): Raw | null {
	switch (type) {
		case 'sleep':
			return pick(raw, {
				location: (v) => optStr(v, TEXT),
				wokeBy: (v) => v === undefined || v === 'self' || v === 'us',
				wakeCycle: optNum
			});
		case 'feed': {
			if (raw.kind === 'breast') {
				if (!Array.isArray(raw.segments)) return null;
				const segments = [];
				for (const s of raw.segments) {
					if (!isObj(s) || (s.side !== 'L' && s.side !== 'R') || !isNum(s.start)) return null;
					// "Done" on one phone can leave a side open on the server: it ended with the feed.
					segments.push({ side: s.side, start: s.start, end: isNum(s.end) ? s.end : end });
				}
				return { kind: 'breast', segments };
			}
			if (raw.kind === 'bottle')
				return pick(raw, {
					kind: () => true,
					ml: isNum,
					milk: (v) => v === 'breast' || v === 'formula'
				});
			if (raw.kind === 'pump')
				return pick(raw, {
					kind: () => true,
					ml: isNum,
					side: (v) => v === undefined || v === 'L' || v === 'R' || v === 'both'
				});
			return null;
		}
		case 'diaper':
			return pick(raw, {
				wet: (v) => typeof v === 'boolean',
				dirty: (v) => typeof v === 'boolean',
				color: (v) => v === undefined || COLORS.includes(v as PooColor)
			});
		case 'tummy':
			// A pause belongs to a running timer; a finished one keeps only the total.
			return pick(raw, { pausedMs: optNum });
		case 'temp':
			return pick(raw, { celsius: isNum });
		case 'growth':
			return pick(raw, { weightG: optNum, lengthCm: optNum, headCm: optNum });
		case 'medicine':
			return pick(raw, {
				name: (v) => isStr(v, TEXT),
				dose: (v) => optStr(v, TEXT),
				daily: (v) => optStr(v, 200)
			});
		case 'meal':
			return pick(raw, {
				foods: (v) => optStr(v, TEXT),
				firstTime: optBool,
				reaction: (v) => optStr(v, TEXT)
			});
		case 'visit':
			return pick(raw, { weightG: optNum, lengthCm: optNum });
		case 'vitaminD':
		case 'bath':
		case 'note':
			return {};
	}
}

/** One entry from the file, or null: deleted, still running, or not an entry. */
function readEvent(raw: unknown): BabyEvent | null {
	if (!isObj(raw) || raw.deleted === true) return null;
	if (!isId(raw.id) || !TYPES.includes(raw.type as EventType)) return null;
	if (!isNum(raw.start)) return null;
	// A timer that was running when the backup was made would run on for weeks.
	// Any other entry is a moment: without an end, it ended when it began.
	const timed = raw.type === 'sleep' || raw.type === 'tummy' || raw.type === 'feed';
	const end = raw.end === null && !timed ? raw.start : raw.end;
	if (!isNum(end) || end < raw.start) return null;
	if (!isStr(raw.createdBy, 200) || !isNum(raw.createdAt) || !isNum(raw.updatedAt)) return null;
	if (!optStr(raw.note, 10_000) || !optStr(raw.updatedBy, 200) || !isObj(raw.data)) return null;
	const data = readData(raw.type as EventType, raw.data, end);
	if (!data) return null;
	return {
		id: raw.id,
		type: raw.type,
		start: raw.start,
		end,
		...(raw.note ? { note: raw.note } : {}),
		data,
		createdBy: raw.createdBy,
		createdAt: raw.createdAt,
		updatedAt: raw.updatedAt,
		...(raw.updatedBy ? { updatedBy: raw.updatedBy } : {})
	} as BabyEvent;
}

const hour = (v: unknown) => isNum(v) && Number.isInteger(v) && v >= 0 && v <= 23;
const FEEDING: FeedingType[] = ['breast', 'formula', 'mixed'];
const LIMITS: FeedLimit[] = ['all', 'day', 'off'];
/** A photo the app made itself (a small JPEG) or an emoji; nothing else is shown as a picture. */
const isAvatar = (v: unknown) =>
	isStr(v, 400_000) && (v.startsWith('data:image/jpeg;base64,') || v.startsWith('emoji:'));

function readDailyItems(v: unknown): DailyItem[] | null {
	if (!Array.isArray(v) || v.length > 50) return null;
	const out: DailyItem[] = [];
	for (const raw of v) {
		const item = isObj(raw)
			? pick(raw, {
					id: (x) => isStr(x, 200) && x !== '',
					name: (x) => isStr(x, 200),
					remindMin: optNum,
					dose: (x) => optStr(x, 200)
				})
			: null;
		if (!item) return null;
		out.push(item as unknown as DailyItem);
	}
	return out;
}

function readProfile(raw: unknown): BabyProfile | null {
	if (!isObj(raw)) return null;
	const profile = pick(raw, {
		name: (v) => isStr(v, 200) && v.trim() !== '',
		birthDate: (v) => isStr(v, 10) && /^\d{4}-\d{2}-\d{2}$/.test(v),
		sex: (v) => v === undefined || (['m', 'f'] as Sex[]).includes(v as Sex),
		avatar: (v) => v === undefined || isAvatar(v),
		feedingType: (v) => FEEDING.includes(v as FeedingType),
		weightRegained: (v) => typeof v === 'boolean',
		birthWeightG: optNum,
		wakingReleased: optBool,
		maxFeedGapMin: isNum,
		feedLimit: (v) => v === undefined || LIMITS.includes(v as FeedLimit),
		maxFeedGapNightMin: optNum,
		napCapMin: optNum,
		morningWakeMin: optNum,
		dailyItems: (v) => v === undefined || readDailyItems(v) !== null,
		mobile: optBool,
		enabledTypes: (v) => Array.isArray(v) && v.every((x) => TYPES.includes(x as EventType)),
		nightStartHour: hour,
		nightEndHour: hour
	});
	if (!profile) return null;
	if (profile.dailyItems) profile.dailyItems = readDailyItems(profile.dailyItems);
	return profile as unknown as BabyProfile;
}

/** Reads the text of a backup file. Entries that can't be read are left out and counted. */
export function readBackup(text: string): ReadResult {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return { ok: false, reason: 'notBackup' };
	}
	if (!isObj(raw) || raw.format !== BACKUP_FORMAT || !isNum(raw.version))
		return { ok: false, reason: 'notBackup' };
	if (raw.version > BACKUP_VERSION) return { ok: false, reason: 'newer' };
	const baby = readProfile(raw.baby);
	if (!baby || !Array.isArray(raw.events)) return { ok: false, reason: 'notBackup' };
	const events: BabyEvent[] = [];
	const seen = new Set<string>();
	for (const item of raw.events) {
		const e = readEvent(item);
		if (!e || seen.has(e.id)) continue;
		seen.add(e.id);
		events.push(e);
	}
	const members = (Array.isArray(raw.members) ? raw.members : [])
		.filter(
			(m): m is { id: string; name: string } => isObj(m) && isStr(m.id, 200) && isStr(m.name, 200)
		)
		.map((m) => ({ id: m.id, name: m.name }));
	return {
		ok: true,
		backup: {
			format: BACKUP_FORMAT,
			version: raw.version,
			exportedAt: isNum(raw.exportedAt) ? raw.exportedAt : 0,
			baby,
			members,
			events
		},
		unreadable: raw.events.length - events.length
	};
}

// --- Working out what a restore does -------------------------------------------

export interface RestorePlan {
	/** Entries to write: the ones this family doesn't have, and deleted ones to bring back. */
	write: BabyEvent[];
	/** How many of `write` are new here. */
	added: number;
	/** How many of `write` exist here but were deleted. */
	broughtBack: number;
	/** Entries of the file that are here already; they stay as they are. */
	kept: number;
	/** Names of people who logged entries of `write` and aren't in this family: saved as `me`. */
	strangers: string[];
}

/**
 * What restoring `backup` into a family with `current` entries does. An entry
 * that is here and not deleted is never touched, so a restore can't undo newer
 * changes; running it twice changes nothing the second time.
 *
 * Who logged an entry is kept when that person is a member here, by id or
 * else by name; other entries are saved under `me`.
 */
export function planRestore(
	backup: Backup,
	current: readonly BabyEvent[],
	members: readonly Member[],
	me: string,
	now: Ms
): RestorePlan {
	const here = new Map(current.map((e) => [e.id, e]));
	const ids = new Set(members.map((m) => m.id));
	const key = (name: string) => name.trim().toLocaleLowerCase();
	// A name two members share says nothing about which of them it was.
	const byName = new Map<string, string | null>();
	for (const m of members) byName.set(key(m.name), byName.has(key(m.name)) ? null : m.id);
	const names = new Map(backup.members.map((m) => [m.id, m.name]));
	const strangers = new Set<string>();
	const who = (id: string, count: boolean): string => {
		if (ids.has(id)) return id;
		const name = names.get(id);
		const match = name === undefined ? null : byName.get(key(name));
		if (match) return match;
		if (count && name) strangers.add(name);
		return me;
	};

	const plan: RestorePlan = { write: [], added: 0, broughtBack: 0, kept: 0, strangers: [] };
	for (const e of backup.events) {
		const existing = here.get(e.id);
		if (existing && !existing.deleted) {
			plan.kept++;
			continue;
		}
		const { updatedBy, ...rest } = e;
		if (existing) {
			// Who logged an entry can't change, and the newer time makes it win on every phone.
			plan.write.push({ ...rest, createdBy: existing.createdBy, updatedAt: now, updatedBy: me });
			plan.broughtBack++;
		} else {
			const editor = updatedBy && ids.has(updatedBy) ? { updatedBy } : {};
			plan.write.push({
				...rest,
				createdBy: who(e.createdBy, true),
				// Not from the future: such an entry would win over every later edit,
				// and the reminder plan counts from the newest change.
				updatedAt: Math.min(e.updatedAt, now),
				...editor
			});
			plan.added++;
		}
	}
	plan.strangers = [...strangers].toSorted((a, b) => a.localeCompare(b));
	return plan;
}

/** The first and the last day of the entries, or null for a file without any. */
export function backupSpan(backup: Backup): { from: Ms; to: Ms } | null {
	if (backup.events.length === 0) return null;
	let from = Infinity;
	let to = -Infinity;
	for (const e of backup.events) {
		from = Math.min(from, e.start);
		to = Math.max(to, e.start);
	}
	return { from, to };
}
