// A saved order held against the default one. Pure; used for the widgets of
// Home and the cards of a detail page, both arranged per phone.

/**
 * The saved order first, without ids the default doesn't know and without
 * repeats. Ids the saved order doesn't know (added since, or newly shown) go
 * after their nearest earlier default neighbour that is already placed.
 */
export function mergeOrder<T>(saved: readonly unknown[], base: readonly T[]): T[] {
	const order = saved.filter((id, i): id is T => base.includes(id as T) && saved.indexOf(id) === i);
	for (const id of base) {
		if (order.includes(id)) continue;
		const before = base.slice(0, base.indexOf(id)).findLast((x) => order.includes(x));
		order.splice(before === undefined ? 0 : order.indexOf(before) + 1, 0, id);
	}
	return order;
}

/**
 * `moved` is some of `full` in a new order (the ones on screen, just dragged).
 * They take the places they held together; the rest stay where they were.
 */
export function moveWithin<T>(full: readonly T[], moved: readonly T[]): T[] {
	const next = moved.filter((id) => full.includes(id));
	let k = 0;
	return full.map((id) => (next.includes(id) ? next[k++] : id));
}
