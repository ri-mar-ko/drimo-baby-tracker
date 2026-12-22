// The app's language: which dictionary `t` points at, and the date and number
// formatters that follow it. The text itself lives in src/lib/i18n/<lang>/.
//
// The language is fixed when the app loads (changing it in settings reloads
// the app), so nothing here is reactive. Tests and the worker switch with
// setLang(). Read `t` when the text is needed, not at the top of a module:
// a string captured at import time stays in the language of that moment.
import { en, name as enName } from './i18n/en/index';
import { sk, name as skName } from './i18n/sk/index';
import type { Shape } from './i18n/shape';

export { g, setSexSource } from './i18n/grammar';

export type Dictionary = Shape<typeof en>;
export type Lang = 'en' | 'sk';

const dictionaries: Record<Lang, Dictionary> = { en, sk };

/** The languages on offer, each under its own name. */
export const languages: { value: Lang; label: string }[] = [
	{ value: 'en', label: enName },
	{ value: 'sk', label: skName }
];

const LANG_KEY = 'drimo-lang';

/**
 * The language to start in: the one chosen on this phone, otherwise Slovak on
 * a Slovak phone and English everywhere else.
 */
export function pickLang(saved: string | null | undefined, phone: string | undefined): Lang {
	if (saved === 'en' || saved === 'sk') return saved;
	return phone?.toLowerCase().startsWith('sk') ? 'sk' : 'en';
}

const phoneLanguage = () => (typeof navigator !== 'undefined' ? navigator.language : undefined);

function savedLang(): string | null {
	try {
		return typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
	} catch {
		return null;
	}
}

/**
 * The locale for dates and numbers. English follows the phone's own English
 * (12/19 on a US phone, 19/12 on a British one) and is day-first elsewhere.
 */
function localeFor(lang: Lang): string {
	if (lang === 'sk') return 'sk-SK';
	const phone = phoneLanguage();
	return phone?.toLowerCase().startsWith('en') &&
		Intl.DateTimeFormat.supportedLocalesOf(phone).length
		? phone
		: 'en-GB';
}

let lang: Lang = pickLang(savedLang(), phoneLanguage());
let locale = localeFor(lang);

/** The current dictionary: `t.common.save`, `t.types.sleep`. */
export let t: Dictionary = dictionaries[lang];

if (typeof document !== 'undefined') {
	document.documentElement.lang = lang;
	// The name under the app icon and its shortcuts come from the manifest, which
	// can't follow the language by itself: every other language has its own copy.
	const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
	if (manifest && lang !== 'en')
		manifest.href = manifest.href.replace('manifest.webmanifest', `manifest.${lang}.webmanifest`);
}

export const currentLang = (): Lang => lang;

/**
 * Switch the language in place. For tests and the worker; the app itself uses
 * chooseLang(). `localeTag` pins the date and number format (`'en-US'`).
 */
export function setLang(next: Lang, localeTag: string = localeFor(next)) {
	lang = next;
	locale = localeTag;
	t = dictionaries[next];
}

/**
 * Run `fn` in another language and switch back: for text that another phone
 * will show, such as the push reminders.
 */
export function inLang<T>(other: Lang, fn: () => T): T {
	const before = { lang, locale };
	setLang(other);
	try {
		return fn();
	} finally {
		setLang(before.lang, before.locale);
	}
}

/** The settings switch: remember the language on this phone and reload into it. */
export function chooseLang(next: Lang) {
	if (next === lang) return;
	localStorage.setItem(LANG_KEY, next);
	location.reload();
}

// --- Formatters that follow the language ---------------------------------------

/**
 * A date or time formatter in the current language, made on first use:
 * `const dm = dateFormatter({ day: 'numeric', month: 'numeric' })`, then
 * `dm.format(ms)`. Times are on the 24-hour clock in every language.
 */
export function dateFormatter(options: Intl.DateTimeFormatOptions) {
	const made = new Map<string, Intl.DateTimeFormat>();
	const timed = 'hour' in options || 'timeStyle' in options;
	const current = () => {
		let f = made.get(locale);
		if (!f) {
			f = new Intl.DateTimeFormat(
				locale,
				timed && lang !== 'sk' ? { hourCycle: 'h23', ...options } : options
			);
			made.set(locale, f);
		}
		return f;
	};
	return {
		format: (date?: number | Date) => current().format(date),
		formatToParts: (date?: number | Date) => current().formatToParts(date)
	};
}

/** A number formatter in the current language: `numberFormatter().format(3420)`. */
export function numberFormatter(options?: Intl.NumberFormatOptions) {
	const made = new Map<string, Intl.NumberFormat>();
	return {
		format: (n: number) => {
			let f = made.get(locale);
			if (!f) made.set(locale, (f = new Intl.NumberFormat(locale, options)));
			return f.format(n);
		}
	};
}
