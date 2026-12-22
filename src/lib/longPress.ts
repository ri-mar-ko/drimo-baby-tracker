// Long-press attachment. Fires after `ms` without
// moving, and swallows the click that follows so the detail doesn't open too.
export function longPress(cb: () => void, ms = 480) {
	return (node: HTMLElement) => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let x = 0;
		let y = 0;
		let fired = false;
		const down = (e: PointerEvent) => {
			fired = false;
			x = e.clientX;
			y = e.clientY;
			timer = setTimeout(() => {
				fired = true;
				navigator.vibrate?.(15);
				cb();
			}, ms);
		};
		const move = (e: PointerEvent) => {
			if (Math.hypot(e.clientX - x, e.clientY - y) > 8) clearTimeout(timer);
		};
		const cancel = () => clearTimeout(timer);
		const click = (e: MouseEvent) => {
			if (!fired) return;
			fired = false;
			e.preventDefault();
			e.stopImmediatePropagation();
		};
		const menu = (e: Event) => e.preventDefault();
		node.addEventListener('pointerdown', down);
		node.addEventListener('pointermove', move);
		node.addEventListener('pointerup', cancel);
		node.addEventListener('pointercancel', cancel);
		node.addEventListener('pointerleave', cancel);
		node.addEventListener('click', click, true);
		node.addEventListener('contextmenu', menu);
		return () => {
			clearTimeout(timer);
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerup', cancel);
			node.removeEventListener('pointercancel', cancel);
			node.removeEventListener('pointerleave', cancel);
			node.removeEventListener('click', click, true);
			node.removeEventListener('contextmenu', menu);
		};
	};
}
