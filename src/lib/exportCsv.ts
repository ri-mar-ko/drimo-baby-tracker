// CSV export of all entries, as a spreadsheet in the app's language expects it.
import { eventDetail, eventTitle } from './eventText';
import { time } from './format';
import { dateFormatter, t } from './i18n';
import type { BabyEvent, Ms } from './types';

const csvDate = dateFormatter({ day: '2-digit', month: '2-digit', year: 'numeric' });

/**
 * Local time, as a spreadsheet reads it: 30.10.2026 00:13 in Slovak, 10/30/2026 00:13
 * in US English. The date without spaces, so the spreadsheet takes it for a date.
 */
function local(ms: number | null): string {
	if (ms === null) return '';
	return `${csvDate.format(ms).replace(/\s/g, '')} ${time(ms)}`;
}

/** What the entry says, as the Journal shows it: "Nursing · L 10 min · R 5 min", "Drops · 2.5 ml". */
function detail(e: BabyEvent, now: Ms): string {
	// The Journal's "Both" needs its row's icon; spelled out here.
	const title =
		e.type === 'diaper' && e.data.wet && e.data.dirty ? t.events.csv.wetAndDirty : eventTitle(e);
	return [
		title !== t.types[e.type] ? title : '',
		// A note's text is in its own column.
		e.type === 'note' ? '' : eventDetail(e, now),
		e.type === 'sleep' ? (e.data.location?.trim() ?? '') : ''
	]
		.filter(Boolean)
		.join(' · ');
}

/**
 * A spreadsheet runs a cell that starts with = + - or @ as a formula (and some
 * also after a tab or a line break): such text gets a leading apostrophe.
 */
const safe = (cell: string) => (/^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell);

/** Who wrote an entry when that person is no longer in the family. */
export const FORMER_MEMBER = () => t.events.csv.formerMember;

/**
 * Rows in the given order; `who` names the member who wrote the entry ('' when
 * that person is no longer a member).
 */
export function eventsCsv(
	events: readonly BabyEvent[],
	who: (id: string) => string,
	now: Ms = Date.now()
): string {
	const c = t.events.csv.columns;
	const rows: string[][] = [[c.type, c.start, c.end, c.detail, c.note, c.by]];
	for (const e of events) {
		rows.push([
			t.types[e.type] ?? e.type,
			local(e.start),
			local(e.end),
			detail(e, now),
			e.note ?? '',
			e.createdBy ? who(e.createdBy) || FORMER_MEMBER() : ''
		]);
	}
	// The language's own separator (a semicolon in Slovak, a comma in English) and
	// a BOM: Excel then opens it in columns, with diacritics.
	const separator = t.events.csv.separator;
	return (
		'\uFEFF' +
		rows.map((r) => r.map((c) => `"${safe(c).replaceAll('"', '""')}"`).join(separator)).join('\r\n')
	);
}

/** Hands a text file to the browser as a download. */
export function download(filename: string, text: string, type = 'text/csv') {
	const a = document.createElement('a');
	a.href = URL.createObjectURL(new Blob([text], { type }));
	a.download = filename;
	a.click();
	URL.revokeObjectURL(a.href);
}
