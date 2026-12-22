// Grammar helpers for the dictionaries: the baby's gender and plural forms.
// Imports nothing at runtime, so the dictionaries and pure modules can use it.
import type { Sex } from '../types';

// The store tells us the baby's sex (see the end of store.svelte.ts).
let sexSource: () => Sex | undefined = () => undefined;

export function setSexSource(source: () => Sex | undefined) {
	sexSource = source;
}

/**
 * The masculine or feminine form for the baby: `g('zaspal', 'zaspala')`.
 * Masculine while the sex isn't set. Pass `sex` in pure code and tests; without
 * it the store's baby decides (reactive when read in a component).
 * For languages with grammatical gender; English text names the baby or stays neutral.
 */
export function g(m: string, f: string, sex: Sex | undefined = sexSource()): string {
	return sex === 'f' ? f : m;
}

const enRules = new Intl.PluralRules('en');
const skRules = new Intl.PluralRules('sk');

/** English plural: `pluralEn(n, 'day', 'days')`. */
export function pluralEn(n: number, one: string, other: string): string {
	return enRules.select(n) === 'one' ? one : other;
}

/** Slovak plural: `pluralSk(n, 'mesiac', 'mesiace', 'mesiacov')` for 1, for 2–4, and for the rest (0, 5 and more). */
export function pluralSk(n: number, one: string, few: string, other: string): string {
	const rule = skRules.select(n);
	return rule === 'one' ? one : rule === 'few' ? few : other;
}
