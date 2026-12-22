import { describe, expect, it } from 'vitest';
import {
	BACKUP_FORMAT,
	BACKUP_VERSION,
	backupSpan,
	makeBackup,
	planRestore,
	readBackup,
	type Backup
} from './backup';
import { DEFAULT_TYPES, type BabyEvent, type BabyProfile, type Member } from './types';

const baby: BabyProfile = {
	name: 'Emma',
	birthDate: '2026-11-01',
	feedingType: 'breast',
	weightRegained: true,
	maxFeedGapMin: 150,
	enabledTypes: [...DEFAULT_TYPES],
	nightStartHour: 21,
	nightEndHour: 7
};
const members: Member[] = [
	{ id: 'dad', name: 'Dad', initial: 'D', role: 'parent' },
	{ id: 'mom', name: 'Mom', initial: 'M', role: 'parent' }
];
const at = (h: number) => new Date(2026, 11, 1, h).getTime();
const ev = (id: string, patch: Record<string, unknown> = {}): BabyEvent =>
	({
		id,
		type: 'diaper',
		start: at(8),
		end: at(8),
		data: { wet: true, dirty: false },
		createdBy: 'dad',
		createdAt: at(8),
		updatedAt: at(8),
		...patch
	}) as BabyEvent;
const file = (patch: Record<string, unknown> = {}) =>
	JSON.stringify({ ...makeBackup([ev('a')], baby, members, at(12)), ...patch });
const read = (text: string): Backup => {
	const r = readBackup(text);
	if (!r.ok) throw new Error(r.reason);
	return r.backup;
};

describe('makeBackup', () => {
	it('holds the profile, who logged, and the entries that are not deleted, oldest first', () => {
		const b = makeBackup(
			[ev('late', { start: at(10) }), ev('gone', { deleted: true }), ev('early', { start: at(6) })],
			baby,
			members,
			at(12)
		);
		expect(b.format).toBe(BACKUP_FORMAT);
		expect(b.version).toBe(BACKUP_VERSION);
		expect(b.exportedAt).toBe(at(12));
		expect(b.baby).toEqual(baby);
		expect(b.members).toEqual([
			{ id: 'dad', name: 'Dad' },
			{ id: 'mom', name: 'Mom' }
		]);
		expect(b.events.map((e) => e.id)).toEqual(['early', 'late']);
	});

	it('leaves out a timer that is running', () => {
		const b = makeBackup(
			[ev('a'), ev('asleep', { type: 'sleep', end: null, data: {} })],
			baby,
			members,
			at(12)
		);
		expect(b.events.map((e) => e.id)).toEqual(['a']);
	});

	it('survives the trip through a file unchanged', () => {
		const feed = ev('f', {
			type: 'feed',
			end: at(9),
			note: 'sleepy',
			updatedBy: 'mom',
			data: { kind: 'breast', segments: [{ side: 'L', start: at(8), end: at(9) }] }
		});
		const b = makeBackup(
			[ev('a'), feed],
			{ ...baby, sex: 'f', avatar: 'emoji:🐣' },
			members,
			at(12)
		);
		expect(read(JSON.stringify(b))).toEqual(b);
	});
});

describe('readBackup', () => {
	it('refuses what is not a backup', () => {
		expect(readBackup('not json')).toEqual({ ok: false, reason: 'notBackup' });
		expect(readBackup('[]')).toEqual({ ok: false, reason: 'notBackup' });
		expect(readBackup('{"events":[]}')).toEqual({ ok: false, reason: 'notBackup' });
		expect(readBackup(file({ format: 'other' }))).toEqual({ ok: false, reason: 'notBackup' });
		expect(readBackup(file({ events: 'many' }))).toEqual({ ok: false, reason: 'notBackup' });
		expect(readBackup(file({ baby: { name: 'Emma' } }))).toEqual({
			ok: false,
			reason: 'notBackup'
		});
	});

	it('refuses a backup from a newer version of the app', () => {
		expect(readBackup(file({ version: BACKUP_VERSION + 1 }))).toEqual({
			ok: false,
			reason: 'newer'
		});
	});

	it('leaves out entries it cannot read, and counts them', () => {
		const events = [
			ev('good'),
			ev('good'), // the same id twice
			ev('a/b'), // not a document id
			ev('__name__'), // reserved by the database
			ev('x'.repeat(65)),
			ev('running', { type: 'sleep', end: null, data: {} }),
			ev('deleted', { deleted: true }),
			ev('backwards', { end: at(7) }),
			ev('odd-type', { type: 'party' }),
			ev('no-data', { data: null }),
			ev('bad-diaper', { data: { wet: 'yes', dirty: false } }),
			ev('bad-feed', { type: 'feed', data: { kind: 'breast', segments: 'none' } }),
			{ id: 'text' },
			'text',
			null
		];
		const r = readBackup(file({ events }));
		expect(r.ok && r.backup.events.map((e) => e.id)).toEqual(['good']);
		expect(r.ok && r.unreadable).toBe(14);
	});

	it('keeps only the fields the app knows', () => {
		const [e] = read(
			file({
				events: [
					{
						...ev('a'),
						syncedAt: { seconds: 1 },
						extra: 'x',
						data: { wet: true, dirty: true, color: 'green', script: '<b>' }
					}
				],
				baby: { ...baby, admin: true }
			})
		).events;
		expect(e).toEqual(ev('a', { data: { wet: true, dirty: true, color: 'green' } }));
		expect(read(file({ baby: { ...baby, admin: true } })).baby).toEqual(baby);
	});

	it('takes a moment without an end as ended when it began', () => {
		const [e] = read(file({ events: [ev('a', { type: 'note', end: null, data: {} })] })).events;
		expect(e.end).toBe(at(8));
	});

	it('closes a side left open in a finished feed', () => {
		const [e] = read(
			file({
				events: [
					ev('f', {
						type: 'feed',
						end: at(9),
						data: { kind: 'breast', segments: [{ side: 'R', start: at(8), end: null }] }
					})
				]
			})
		).events;
		expect(e.type === 'feed' && e.data.kind === 'breast' && e.data.segments[0].end).toBe(at(9));
	});

	it('takes only a picture the app could have made', () => {
		const withAvatar = (avatar: string) => readBackup(file({ baby: { ...baby, avatar } })).ok;
		expect(withAvatar('emoji:🐣')).toBe(true);
		expect(withAvatar('data:image/jpeg;base64,AAAA')).toBe(true);
		expect(withAvatar('https://example.com/a.png')).toBe(false);
		expect(withAvatar('data:image/svg+xml,<svg onload=alert(1)>')).toBe(false);
	});

	it('checks the daily items', () => {
		const withItems = (dailyItems: unknown) => readBackup(file({ baby: { ...baby, dailyItems } }));
		const good = withItems([{ id: 'd1', name: 'Drops', dose: '5 drops', remindMin: 480, x: 1 }]);
		expect(good.ok && good.backup.baby.dailyItems).toEqual([
			{ id: 'd1', name: 'Drops', remindMin: 480, dose: '5 drops' }
		]);
		expect(withItems([{ name: 'No id' }]).ok).toBe(false);
		expect(withItems('drops').ok).toBe(false);
	});
});

describe('planRestore', () => {
	const backup = (events: BabyEvent[], who = members) => makeBackup(events, baby, who, at(12));
	const NOW = at(20);

	it('adds what is missing and leaves what is here alone', () => {
		const here = [ev('a', { note: 'edited since', updatedAt: at(15) })];
		const plan = planRestore(backup([ev('a'), ev('b')]), here, members, 'dad', NOW);
		expect(plan.write).toEqual([ev('b')]);
		expect(plan).toMatchObject({ added: 1, broughtBack: 0, kept: 1, strangers: [] });
	});

	it('brings back an entry deleted here, newer than the deletion', () => {
		const here = [ev('a', { deleted: true, createdBy: 'mom', updatedAt: at(15) })];
		const plan = planRestore(backup([ev('a')]), here, members, 'dad', NOW);
		expect(plan.write).toEqual([ev('a', { createdBy: 'mom', updatedAt: NOW, updatedBy: 'dad' })]);
		expect(plan).toMatchObject({ added: 0, broughtBack: 1, kept: 0 });
	});

	it('never dates a restored entry in the future', () => {
		const plan = planRestore(
			backup([ev('a', { updatedAt: NOW + 86_400_000 })]),
			[],
			members,
			'dad',
			NOW
		);
		expect(plan.write[0].updatedAt).toBe(NOW);
	});

	it('changes nothing the second time', () => {
		const first = planRestore(backup([ev('a'), ev('b')]), [], members, 'dad', NOW);
		const second = planRestore(backup([ev('a'), ev('b')]), first.write, members, 'dad', NOW);
		expect(second.write).toEqual([]);
		expect(second.kept).toBe(2);
	});

	it('keeps who logged an entry when that person is here under another id, by name', () => {
		const old = [
			{ id: 'old-dad', name: 'Dad', initial: 'D' },
			{ id: 'old-mom', name: ' mom ', initial: 'M' }
		];
		const plan = planRestore(
			backup([ev('a', { createdBy: 'old-dad' }), ev('b', { createdBy: 'old-mom' })], old),
			[],
			members,
			'dad',
			NOW
		);
		expect(plan.write.map((e) => e.createdBy)).toEqual(['dad', 'mom']);
		expect(plan.strangers).toEqual([]);
	});

	it('saves entries of people who are not here under the restorer, and names them', () => {
		const old = [
			{ id: 'old-dad', name: 'Dad', initial: 'D' },
			{ id: 'nana', name: 'Nana', initial: 'N' }
		];
		const plan = planRestore(
			backup(
				[
					ev('a', { createdBy: 'nana', updatedBy: 'nana' }),
					ev('b', { createdBy: 'nana' }),
					ev('c', { createdBy: 'unknown' })
				],
				old
			),
			[],
			members,
			'mom',
			NOW
		);
		expect(plan.write.map((e) => e.createdBy)).toEqual(['mom', 'mom', 'mom']);
		expect(plan.write[0].updatedBy).toBeUndefined();
		expect(plan.strangers).toEqual(['Nana']);
	});

	it('does not guess between two members with the same name', () => {
		const twins: Member[] = [
			{ id: 'a1', name: 'Alex', initial: 'A' },
			{ id: 'a2', name: 'Alex', initial: 'A' }
		];
		const plan = planRestore(
			backup([ev('a', { createdBy: 'old' })], [{ id: 'old', name: 'Alex', initial: 'A' }]),
			[],
			twins,
			'a2',
			NOW
		);
		expect(plan.write[0].createdBy).toBe('a2');
		expect(plan.strangers).toEqual(['Alex']);
	});
});

describe('backupSpan', () => {
	it('is the first and the last entry, or nothing', () => {
		const b = makeBackup([ev('a', { start: at(9), end: at(9) }), ev('b')], baby, members, at(12));
		expect(backupSpan(b)).toEqual({ from: at(8), to: at(9) });
		expect(backupSpan(makeBackup([], baby, members, at(12)))).toBeNull();
	});
});
