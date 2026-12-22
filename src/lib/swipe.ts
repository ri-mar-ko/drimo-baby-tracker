// Horizontal swipe between periods. Swipe left = next, right = previous.
// Vertical scrolling keeps working (touch-action: pan-y); horizontal
// scrollers, inputs and [data-no-swipe] areas are left alone, and so is an open
// sheet or dialog: a drag inside it never changes the day behind it.
import type { Attachment } from 'svelte/attachments';

interface SwipeOptions {
	next: () => void;
	prev: () => void;
	canNext?: () => boolean;
	canPrev?: () => boolean;
}

const THRESHOLD = 60;
export const IGNORE =
	'[data-no-swipe], .overflow-x-auto, input, textarea, [role="slider"], [role="dialog"]';

/**
 * Whether a drag from `target` may swipe: not from an ignored area, and not
 * while a modal sheet is open (its backdrop sits outside the dialog itself).
 */
export function startsSwipe(
	target: Element | null,
	doc: Pick<Document, 'querySelector'> = document
) {
	if (!target?.closest || target.closest(IGNORE)) return false;
	return !doc.querySelector('[aria-modal="true"]');
}

export function swipe(opts: SwipeOptions): Attachment<HTMLElement> {
	return (el) => {
		let active = false;
		let axis: 'h' | 'v' | null = null;
		let x0 = 0;
		let y0 = 0;
		let dx = 0;
		el.style.touchAction = 'pan-y';

		const allowed = (d: number) =>
			d < 0 ? (opts.canNext?.() ?? true) : (opts.canPrev?.() ?? true);

		function down(e: PointerEvent) {
			if (e.button !== 0 || !startsSwipe(e.target as Element | null)) return;
			active = true;
			axis = null;
			x0 = e.clientX;
			y0 = e.clientY;
			dx = 0;
			// Track on window so a finger that leaves the element still ends the swipe.
			window.addEventListener('pointermove', move);
			window.addEventListener('pointerup', end);
			window.addEventListener('pointercancel', end);
		}

		function move(e: PointerEvent) {
			if (!active) return;
			dx = e.clientX - x0;
			const dy = e.clientY - y0;
			if (!axis && (Math.abs(dx) > 10 || Math.abs(dy) > 10))
				axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
			if (axis !== 'h') return;
			// Rubber band: follows the finger, resists when there is nowhere to go.
			el.style.transition = 'none';
			el.style.transform = `translateX(${dx * (allowed(dx) ? 0.35 : 0.08)}px)`;
		}

		function end() {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', end);
			window.removeEventListener('pointercancel', end);
			if (!active) return;
			active = false;
			const wasSwipe = axis === 'h';
			const commit = wasSwipe && Math.abs(dx) > THRESHOLD && allowed(dx);

			if (wasSwipe) {
				// Swallow the click that would otherwise fire on a tile under the finger,
				// but only briefly, so a later real tap is never eaten.
				const swallow = (e: Event) => {
					e.stopPropagation();
					e.preventDefault();
				};
				el.addEventListener('click', swallow, { capture: true, once: true });
				setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 350);
			}

			if (!commit) {
				el.style.transition = 'transform 200ms ease';
				el.style.transform = '';
				return;
			}

			if (dx < 0) opts.next();
			else opts.prev();
			// New content slides in from the side it came from.
			el.style.transition = 'none';
			el.style.transform = `translateX(${dx < 0 ? 48 : -48}px)`;
			el.style.opacity = '0.4';
			requestAnimationFrame(() => {
				el.style.transition = 'transform 220ms ease, opacity 220ms ease';
				el.style.transform = '';
				el.style.opacity = '';
			});
		}

		el.addEventListener('pointerdown', down);
		return () => {
			el.removeEventListener('pointerdown', down);
			end();
		};
	};
}
