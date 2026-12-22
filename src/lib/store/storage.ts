// What the store keeps in this phone's localStorage: the demo's entries and
// profile, and the two per-device settings (theme and dark hours). Plain data
// in and out; the store decides when to read and write.
import type { BabyEvent, BabyProfile } from '../types';

const DEMO_KEY = 'drimo-demo-data';
const THEME_KEY = 'drimo-theme';
const DARK_HOURS_KEY = 'drimo-dark-hours';

export type Theme = 'auto' | 'light' | 'dark';

export interface SavedDemo {
	events: BabyEvent[];
	baby: BabyProfile;
	/** Which sample family it began as, and in which language its names and notes are. */
	kind?: string;
	lang?: string;
}

/** The saved demo, or null when there is none or it can't be read. */
export function readDemo(): SavedDemo | null {
	const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DEMO_KEY) : null;
	if (raw) {
		try {
			const parsed = JSON.parse(raw) as SavedDemo;
			return { events: parsed.events, baby: parsed.baby, kind: parsed.kind, lang: parsed.lang };
		} catch {
			// unreadable: as if there were none
		}
	}
	return null;
}

export function writeDemo(demo: SavedDemo) {
	localStorage.setItem(DEMO_KEY, JSON.stringify(demo));
}

export function readTheme(): Theme {
	return (
		(typeof localStorage !== 'undefined' && (localStorage.getItem(THEME_KEY) as Theme)) || 'auto'
	);
}

export function writeTheme(theme: Theme) {
	localStorage.setItem(THEME_KEY, theme);
}

export function readDarkHours(): { start: number; end: number } | null {
	if (typeof localStorage === 'undefined') return null;
	try {
		const h = JSON.parse(localStorage.getItem(DARK_HOURS_KEY) ?? 'null');
		return h && Number.isInteger(h.start) && Number.isInteger(h.end) ? h : null;
	} catch {
		return null;
	}
}

export function writeDarkHours(hours: { start: number; end: number } | null) {
	if (hours) localStorage.setItem(DARK_HOURS_KEY, JSON.stringify(hours));
	else localStorage.removeItem(DARK_HOURS_KEY);
}
