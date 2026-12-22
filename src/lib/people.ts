// A soft colour per person, so entries can be told apart at a glance. The same
// on every phone. Mum is pink and dad is blue; the app has no field for which
// parent is which, so it goes by the name: the Slovak and English words for mum
// and dad, else a first name ending in -a is taken as hers. Each of the two colours goes to one
// person (parents first); everyone else gets the next free colour.
import { store } from './store.svelte';
import type { Member } from './types';

const MOM = 'bg-[var(--mom)]';
const DAD = 'bg-[var(--dad)]';
const REST = [
	'bg-accent',
	'bg-[var(--diaper)]',
	'bg-[var(--tummy)]',
	'bg-[var(--feed)]',
	'bg-[var(--c-dirty)]',
	'bg-[var(--c-night)]'
];
const UNKNOWN = 'bg-muted';

const plain = (s: string) =>
	s
		.trim()
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');

/** Which parent a name reads as; a guess, for the colour only. */
export function parentKind(name: string): 'mom' | 'dad' {
	const n = plain(name);
	if (/^(mam|mat|mom|mum)/.test(n)) return 'mom';
	if (/^(ock|oco|otec|otc|tat|dad|tati)/.test(n)) return 'dad';
	return n.endsWith('a') ? 'mom' : 'dad';
}

/** A colour class for each member, by id. */
export function personColors(people: readonly Member[]): Map<string, string> {
	// Parents first, then by id: the same order on every phone.
	const order = people.toSorted(
		(a, b) =>
			Number((a.role ?? 'parent') !== 'parent') - Number((b.role ?? 'parent') !== 'parent') ||
			a.id.localeCompare(b.id)
	);
	const out = new Map<string, string>();
	const used = new Set<string>();
	for (const p of order) {
		const wanted = parentKind(p.name) === 'mom' ? MOM : DAD;
		const color = !used.has(wanted)
			? wanted
			: (REST.find((c) => !used.has(c)) ?? REST[out.size % REST.length]);
		used.add(color);
		out.set(p.id, color);
	}
	return out;
}

export function personColor(id: string): string {
	return personColors(store.members).get(id) ?? UNKNOWN;
}
