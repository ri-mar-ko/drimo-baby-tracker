// When a new version of the app, downloaded and waiting, may take over without
// asking. Taking over reloads the page, so it must not cost a tap or typed text.

export interface UpdateMoment {
	/** Past sign-in and setup: Home, Journal and the rest. */
	inApp: boolean;
	/**
	 * Something would be lost: a sheet is open (text may be half typed), an
	 * Undo is still on offer, or a file is being chosen.
	 */
	busy: boolean;
	/** The app is in the background. */
	hidden: boolean;
	/** Someone has tapped or typed since this page loaded. */
	touched: boolean;
}

/**
 * Yes right after the app opens, before anyone touched it, and yes whenever it
 * goes to the background. In between, the "New version" pill asks. Never during
 * sign-in or setup (the Google window puts the app in the background) and never
 * while something would be lost.
 */
export function canUpdateQuietly(m: UpdateMoment): boolean {
	if (!m.inApp || m.busy) return false;
	return m.hidden || !m.touched;
}

let holds = 0;

/**
 * Keeps a quiet update away until the returned function is called. For a step
 * that sends the app to the background on purpose, like choosing a file.
 */
export function holdUpdates(): () => void {
	let held = true;
	holds++;
	return () => {
		if (held) holds--;
		held = false;
	};
}

export const updatesHeld = () => holds > 0;
