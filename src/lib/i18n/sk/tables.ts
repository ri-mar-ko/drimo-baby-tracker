import type { tables as en } from '../en/tables';
import { pluralSk } from '../grammar';
import type { Shape } from '../shape';

export const tables = {
	diaperMin: (wet: number, dirty: number) =>
		`aspoň ${wet} ${pluralSk(wet, 'mokrá', 'mokré', 'mokrých')}${dirty ? `, ${dirty} ${pluralSk(dirty, 'pokakaná', 'pokakané', 'pokakaných')}` : ''} denne`,
	tummyHint: {
		upTo2Weeks: '1–2 min, 2–3× denne',
		upTo4Weeks: '2–3 min, 3–4× denne',
		upTo7Weeks: '3–5 min, viackrát denne',
		later: 'spolu ~30 min, po častiach'
	}
} satisfies Shape<typeof en>;
