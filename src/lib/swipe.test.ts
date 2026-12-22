import { describe, expect, it } from 'vitest';
import { startsSwipe } from './swipe';

// A tiny stand-in for the DOM: elements with a tag, classes and attributes,
// and closest() for the simple selectors swipe.ts uses.
interface Node {
	tag: string;
	cls?: string[];
	attrs?: Record<string, string>;
	parent?: Node;
}
function matches(n: Node, sel: string): boolean {
	sel = sel.trim();
	const attr = sel.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
	if (attr)
		return attr[1] in (n.attrs ?? {}) && (attr[2] === undefined || n.attrs![attr[1]] === attr[2]);
	if (sel.startsWith('.')) return (n.cls ?? []).includes(sel.slice(1));
	return n.tag === sel;
}
function el(n: Node): Element {
	return {
		closest(selector: string) {
			for (let x: Node | undefined = n; x; x = x.parent)
				if (selector.split(',').some((s) => matches(x!, s))) return el(x);
			return null;
		}
	} as unknown as Element;
}
const page: Node = { tag: 'div' };
const noModal = { querySelector: () => null };
const modalOpen = {
	querySelector: (s: string) => (s.includes('aria-modal') ? ({} as Element) : null)
};

describe('startsSwipe', () => {
	it('swipes from ordinary content', () => {
		expect(startsSwipe(el({ tag: 'button', parent: page }), noModal)).toBe(true);
	});

	it('leaves inputs, scrollers and marked areas alone', () => {
		expect(startsSwipe(el({ tag: 'input', parent: page }), noModal)).toBe(false);
		const grip = { tag: 'button', attrs: { 'data-no-swipe': '' }, parent: page };
		expect(startsSwipe(el({ tag: 'svg', parent: grip }), noModal)).toBe(false);
		const scroller = { tag: 'div', cls: ['overflow-x-auto'], parent: page };
		expect(startsSwipe(el({ tag: 'span', parent: scroller }), noModal)).toBe(false);
	});

	it('never swipes through a sheet: inside the dialog, or anywhere while one is open', () => {
		const dialog = { tag: 'div', attrs: { role: 'dialog', 'aria-modal': 'true' }, parent: page };
		expect(startsSwipe(el({ tag: 'button', parent: dialog }), noModal)).toBe(false);
		// the backdrop is outside the dialog element, but a sheet is open
		expect(startsSwipe(el({ tag: 'button', parent: page }), modalOpen)).toBe(false);
	});

	it('ignores a target that is not an element', () => {
		expect(startsSwipe(null, noModal)).toBe(false);
	});
});
