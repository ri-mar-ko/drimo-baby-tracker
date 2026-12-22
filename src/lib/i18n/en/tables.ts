// The age tables in guidance/tables.ts: the daily diaper minimum and the tummy-time hints.

export const tables = {
	/** "at least 6 wet, 2 dirty a day"; `dirty` 0 leaves the dirty ones out. */
	diaperMin: (wet: number, dirty: number) =>
		`at least ${wet} wet${dirty ? `, ${dirty} dirty` : ''} a day`,
	/** How to reach the day's tummy time, by age. */
	tummyHint: {
		upTo2Weeks: '1–2 min, 2–3× a day',
		upTo4Weeks: '2–3 min, 3–4× a day',
		upTo7Weeks: '3–5 min, several times a day',
		later: '~30 min total, in short sessions'
	}
};
