// Home as this phone shows it: the order of the widgets and the hidden ones.
// Per phone, not shared: each parent arranges their own.
import { OFF_BY_DEFAULT, type SavedLayout, type WidgetId } from './homeWidgets';

const KEY = 'drimo-home-layout';
const OFFER_KEY = 'drimo-hide-declined';

function read<T>(key: string, fallback: T): T {
	if (typeof localStorage === 'undefined') return fallback;
	try {
		return { ...fallback, ...JSON.parse(localStorage.getItem(key) ?? '{}') };
	} catch {
		return fallback;
	}
}

class HomeLayout {
	saved = $state<SavedLayout>(read<SavedLayout>(KEY, { order: [], hidden: [] }));
	/** Arranging the widgets: Home shows grips and badges, the tab bar gives way. */
	editing = $state(false);
	/** "Hide?" was answered with no for these; not asked again. */
	declined = $state<{ ids: WidgetId[] }>(read(OFFER_KEY, { ids: [] as WidgetId[] }));

	#save() {
		localStorage.setItem(KEY, JSON.stringify(this.saved));
	}

	setOrder(order: WidgetId[]) {
		this.saved = { ...this.saved, order };
		this.#save();
	}

	toggle(id: WidgetId) {
		// A widget that is off by default is added to `shown`; the others are hidden by name.
		const key = OFF_BY_DEFAULT.includes(id) ? 'shown' : 'hidden';
		const list = this.saved[key] ?? [];
		this.saved = {
			...this.saved,
			[key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
		};
		this.#save();
	}

	decline(id: WidgetId) {
		this.declined = { ids: [...this.declined.ids, id] };
		localStorage.setItem(OFFER_KEY, JSON.stringify(this.declined));
	}

	/** Back to the order the baby's age suggests, everything shown. */
	reset() {
		this.saved = { order: [], hidden: [] };
		this.#save();
	}
}

export const homeLayout = new HomeLayout();
