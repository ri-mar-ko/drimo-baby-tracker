// Drag to reorder, by a handle. Items carry
// data-sort-group and data-sort-id; the list reorders live under the finger
// (with animate:flip on the items it slides). 'list' places by the vertical
// midpoints, 'grid' swaps with the item under the pointer.

export class Sorter {
	dragging = $state<string | null>(null);
	#get: () => string[];
	#set: (ids: string[]) => void;
	#group = '';
	#mode: 'list' | 'grid' = 'list';
	/** After a grid swap, wait out the slide so the old spot isn't hit again. */
	#quietUntil = 0;

	constructor(get: () => string[], set: (ids: string[]) => void) {
		this.#get = get;
		this.#set = set;
	}

	start(e: PointerEvent, id: string, group: string, mode: 'list' | 'grid' = 'list') {
		e.preventDefault();
		e.stopPropagation();
		this.dragging = id;
		this.#group = group;
		this.#mode = mode;
		const move = (ev: PointerEvent) => this.#move(ev);
		const up = () => {
			this.dragging = null;
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
		navigator.vibrate?.(8);
	}

	#move(ev: PointerEvent) {
		const id = this.dragging;
		if (!id) return;
		const order = this.#get();
		let next: string[] | null = null;
		if (this.#mode === 'list') {
			const others = [
				...document.querySelectorAll<HTMLElement>(`[data-sort-group="${this.#group}"]`)
			].filter((el) => el.dataset.sortId !== id);
			let at = 0;
			for (const el of others) {
				const r = el.getBoundingClientRect();
				if (ev.clientY > r.top + r.height / 2) at++;
			}
			const ids = others.map((el) => el.dataset.sortId!);
			ids.splice(at, 0, id);
			next = ids;
		} else {
			if (performance.now() < this.#quietUntil) return;
			const hit = document
				.elementFromPoint(ev.clientX, ev.clientY)
				?.closest<HTMLElement>(`[data-sort-group="${this.#group}"]`);
			const target = hit?.dataset.sortId;
			if (target && target !== id) {
				const ids = order.filter((x) => x !== id);
				ids.splice(order.indexOf(target), 0, id);
				next = ids;
				this.#quietUntil = performance.now() + 260;
			}
		}
		if (next && next.join() !== order.join()) this.#set(next);
	}
}
