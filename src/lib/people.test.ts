import { describe, expect, it, vi } from 'vitest';

vi.mock('./store.svelte', () => ({ store: { members: [] } }));

import { parentKind, personColors } from './people';
import type { Member } from './types';

const p = (id: string, name: string, role?: Member['role']): Member => ({
	id,
	name,
	initial: name[0],
	role
});

describe('person colours', () => {
	it('reads which parent a name is', () => {
		expect(parentKind('Mamka')).toBe('mom');
		expect(parentKind('Ocko')).toBe('dad');
		expect(parentKind('Peter')).toBe('dad');
		expect(parentKind('Zuzana')).toBe('mom');
		expect(parentKind('Mária')).toBe('mom');
		expect(parentKind('Tato')).toBe('dad');
	});

	it('gives mum pink and dad blue whatever the order', () => {
		const a = personColors([p('u1', 'Ocko'), p('u2', 'Mamka')]);
		expect(a.get('u1')).toContain('--dad');
		expect(a.get('u2')).toContain('--mom');
		const b = personColors([p('z', 'Jana'), p('a', 'Peter')]);
		expect(b.get('z')).toContain('--mom');
		expect(b.get('a')).toContain('--dad');
	});

	it('keeps the two colours for the parents and gives others their own', () => {
		const c = personColors([
			p('a', 'Babka', 'carer'),
			p('b', 'Jana', 'parent'),
			p('c', 'Peter'),
			p('d', 'Dedo', 'viewer')
		]);
		expect(c.get('b')).toContain('--mom');
		expect(c.get('c')).toContain('--dad');
		expect(c.get('a')).not.toContain('--mom');
		expect(c.get('d')).not.toContain('--dad');
		expect(new Set(c.values()).size).toBe(4);
	});
});
