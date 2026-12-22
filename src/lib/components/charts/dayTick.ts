import { weekdayShort } from '#lib/format.ts';
import { t } from '#lib/i18n.ts';

/**
 * The label under day `i` of a chart of `n` days: the weekday in a week, the
 * day of the month on every 2nd (two weeks) or 5th day (a month), and "Today"
 * for today. A number that would run into "Today" is left out.
 */
export function dayTick(day: number, i: number, n: number, todayIndex: number): string {
	if (i === todayIndex) return t.format.today;
	if (n <= 7) return weekdayShort(day);
	const step = n <= 14 ? 2 : 5;
	if (i % step !== 0) return '';
	if (todayIndex >= 0 && Math.abs(i - todayIndex) <= Math.floor(step / 2)) return '';
	return String(new Date(day).getDate());
}
