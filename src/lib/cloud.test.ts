// The Firestore calls are mocked: this checks what cloud.ts asks Firestore to
// do, not that the server or the rules accept it.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fs = vi.hoisted(() => ({
	updateDoc: vi.fn<(...args: unknown[]) => Promise<void>>(() => Promise.resolve()),
	getDoc: vi.fn(),
	DELETE: { deleteField: true }
}));

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
	Timestamp: { fromMillis: (ms: number) => ({ ms }) },
	arrayRemove: vi.fn(),
	arrayUnion: vi.fn(),
	collection: vi.fn(() => ({})),
	deleteDoc: vi.fn(),
	deleteField: () => fs.DELETE,
	doc: vi.fn((...args: unknown[]) => ({ path: args.slice(1).join('/') })),
	getDoc: fs.getDoc,
	getDocs: vi.fn(),
	getDocsFromCache: vi.fn(),
	onSnapshot: vi.fn(),
	query: vi.fn(),
	serverTimestamp: vi.fn(),
	setDoc: vi.fn(),
	updateDoc: fs.updateDoc,
	where: vi.fn(),
	writeBatch: vi.fn()
}));

import { getShare, putProfile } from './cloud';

beforeEach(() => vi.clearAllMocks());

describe('putProfile', () => {
	it('writes the changed keys as baby.<key> paths and deletes removed ones', async () => {
		await putProfile('w1', {
			set: { maxFeedGapMin: 150, dailyItems: [{ id: 'a', name: 'X', remindMin: undefined }] },
			remove: ['napCapMin']
		});
		expect(fs.updateDoc).toHaveBeenCalledWith(
			{ path: 'workspaces/w1' },
			{
				'baby.maxFeedGapMin': 150,
				'baby.dailyItems': [{ id: 'a', name: 'X' }],
				'baby.napCapMin': fs.DELETE
			}
		);
	});
});

describe('getShare', () => {
	it('is null for a link the rules refuse (expired, revoked, unknown)', async () => {
		fs.getDoc.mockRejectedValueOnce(Object.assign(new Error(), { code: 'permission-denied' }));
		await expect(getShare('t')).resolves.toBeNull();
	});

	it('throws when it could not be loaded, so the page offers a retry', async () => {
		fs.getDoc.mockRejectedValueOnce(Object.assign(new Error('offline'), { code: 'unavailable' }));
		await expect(getShare('t')).rejects.toThrow('offline');
	});
});
