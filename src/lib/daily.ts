// The family's daily items: vitamin D (its own entry type, from before) and
// whatever else they give every day. Ticking one off is an ordinary entry, so it
// shows in the Journal and syncs like everything else. No doses and no advice.
import { MIN, addDays, atTime, startOfDay } from './format';
import { t } from './i18n';
import type { BabyEvent, DailyItem, EventType, Ms } from './types';

export const VITAMIN_D = 'vitaminD';

export interface DailyRow {
	id: string;
	name: string;
	remindMin?: number;
	dose?: string;
	/** Today's entry, once ticked off. */
	done: BabyEvent | null;
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function dailyRows(
	events: BabyEvent[],
	day: Ms,
	enabledTypes: readonly EventType[],
	items: readonly DailyItem[] = []
): DailyRow[] {
	const today = events.filter((e) => !e.deleted && e.start >= day && e.start < addDays(day, 1));
	const rows: DailyRow[] = [];
	if (enabledTypes.includes('vitaminD'))
		rows.push({
			id: VITAMIN_D,
			// Shown only: ticking it off writes a vitaminD entry, not this name.
			name: t.types.vitaminD,
			done: today.find((e) => e.type === 'vitaminD') ?? null
		});
	for (const it of items)
		rows.push({
			...it,
			// Its own entry, or the same medicine logged by hand from the + sheet.
			done:
				today.find(
					(e) => e.type === 'medicine' && (e.data.daily === it.id || sameName(e.data.name, it.name))
				) ?? null
		});
	return rows;
}

/** The entry one tap writes for a row: vitamin D as its own type, the rest as a medicine. */
export function dailyEntry(row: DailyRow, at: Ms) {
	if (row.id === VITAMIN_D) return { type: 'vitaminD', start: at, end: at, data: {} } as const;
	const data = { name: row.name, daily: row.id, ...(row.dose ? { dose: row.dose } : {}) };
	return { type: 'medicine', start: at, end: at, data } as const;
}

/**
 * Reminders for the items with a time that aren't ticked off yet that day.
 * The clock time, not minutes after midnight: on a clock-change day 08:00 is
 * not 8 h after midnight.
 */
export function dailyReminders(rows: DailyRow[], day: Ms, now: Ms) {
	return rows
		.filter((r) => r.remindMin !== undefined && !r.done)
		.map((r) => ({
			id: r.id,
			name: r.name,
			at: atTime(day, Math.floor(r.remindMin! / 60), r.remindMin! % 60)
		}))
		.filter((r) => r.at > now - 20 * MIN);
}

/**
 * Today's open reminders and tomorrow's, so tomorrow's still goes out when no
 * phone opens the app between midnight and the reminder time.
 */
export function dailyPlan(
	events: BabyEvent[],
	now: Ms,
	enabledTypes: readonly EventType[],
	items: readonly DailyItem[] = []
) {
	return [startOfDay(now), addDays(startOfDay(now), 1)].flatMap((day) =>
		dailyReminders(dailyRows(events, day, enabledTypes, items), day, now)
	);
}
