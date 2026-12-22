// The cards of a detail page (Sleep, Feeding, Diapers, Tummy time) as this
// phone orders them and hides some. Per phone, not shared, like Home: each
// parent puts what they look at every day on top. The day view has its own
// layout; week and month share one, as they show the same cards.
import { mergeOrder, moveWithin } from './order';
import type { Period } from './periods';

export type SectionId =
	| 'hero'
	| 'now'
	| 'story'
	| 'night'
	| 'tiles'
	| 'colors'
	| 'chart'
	| 'usually'
	| 'pattern'
	| 'stretch'
	| 'regularity'
	| 'nursing';

/** The order until a parent moves something. */
const DAY_SECTIONS: readonly SectionId[] = ['hero', 'now', 'story', 'night', 'tiles', 'colors'];
const PERIOD_SECTIONS: readonly SectionId[] = [
	'hero',
	'chart',
	'usually',
	'story',
	'tiles',
	'pattern',
	'stretch',
	'regularity',
	'nursing',
	'colors'
];
/** Charts whose bars pick a day; "Open that day" follows the last of a run of them. */
export const DAY_CHARTS: readonly SectionId[] = [
	'chart',
	'pattern',
	'stretch',
	'regularity',
	'nursing'
];

const KEY = 'drimo-detail-layout';

interface Saved {
	/** Empty until a card is moved: the default order applies. */
	order: string[];
	hidden: string[];
}

function read(): Record<string, Saved> {
	if (typeof localStorage === 'undefined') return {};
	try {
		const all = JSON.parse(localStorage.getItem(KEY) ?? '{}');
		const out: Record<string, Saved> = {};
		for (const [key, v] of Object.entries((all ?? {}) as Record<string, Partial<Saved> | null>))
			out[key] = {
				order: Array.isArray(v?.order) ? v.order : [],
				hidden: Array.isArray(v?.hidden) ? v.hidden : []
			};
		return out;
	} catch {
		return {};
	}
}

const key = (type: string, period: Period) => `${type}:${period === 'day' ? 'day' : 'period'}`;

class DetailLayout {
	saved = $state<Record<string, Saved>>(read());

	/** Every card of the view in this phone's order, whether it has something to show or not. */
	order(type: string, period: Period): SectionId[] {
		return mergeOrder(
			this.saved[key(type, period)]?.order ?? [],
			period === 'day' ? DAY_SECTIONS : PERIOD_SECTIONS
		);
	}

	isHidden(type: string, period: Period, id: SectionId) {
		return !!this.saved[key(type, period)]?.hidden.includes(id);
	}

	/** Whether this phone moved or hid anything on the view. */
	changed(type: string, period: Period) {
		return key(type, period) in this.saved;
	}

	/** `shown` are the cards on screen in their new order; the others keep their places. */
	move(type: string, period: Period, shown: SectionId[]) {
		this.#set(type, period, { order: moveWithin(this.order(type, period), shown) });
	}

	toggle(type: string, period: Period, id: SectionId) {
		const hidden = this.saved[key(type, period)]?.hidden ?? [];
		this.#set(type, period, {
			hidden: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id]
		});
	}

	/** Back to the default order, everything shown. */
	reset(type: string, period: Period) {
		this.saved = Object.fromEntries(
			Object.entries(this.saved).filter(([k]) => k !== key(type, period))
		);
		this.#save();
	}

	#set(type: string, period: Period, change: Partial<Saved>) {
		const k = key(type, period);
		const was: Saved = this.saved[k] ?? { order: [], hidden: [] };
		this.saved = { ...this.saved, [k]: { ...was, ...change } };
		this.#save();
	}

	#save() {
		localStorage.setItem(KEY, JSON.stringify(this.saved));
	}
}

export const detailLayout = new DetailLayout();
