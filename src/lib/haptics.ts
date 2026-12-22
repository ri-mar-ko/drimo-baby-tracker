// A light tick while dragging a picker. Android stretches each vibration to
// its own minimum length and a new call restarts it, so ticks fired faster
// than that blur into one long buzz; keep them apart.
const GAP_MS = 60;
let last = 0;

export function tick() {
	const now = performance.now();
	if (now - last < GAP_MS) return;
	last = now;
	navigator.vibrate?.(5);
}
