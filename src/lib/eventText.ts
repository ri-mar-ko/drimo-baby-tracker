// Human-readable title and detail line for an event (journal rows).
import { MIN, duration, spanMin } from './format';
import { numberFormatter, t } from './i18n';
import { segmentMin, tummyMs } from './stats';
import type { BabyEvent, Ms } from './types';

const grams = numberFormatter();
/** One decimal, always: "37.2" · "37,2". */
const oneDecimal = numberFormatter({ minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** A length as it was entered: "54.5", "55" · "54,5". */
const measure = numberFormatter({ maximumFractionDigits: 3, useGrouping: false });

export function eventTitle(e: BabyEvent): string {
	if (e.type === 'feed')
		return e.data.kind === 'breast'
			? t.feed.breast
			: e.data.kind === 'bottle'
				? t.feed.bottle
				: t.feed.pump;
	if (e.type === 'medicine') return e.data.name.trim() || t.types.medicine;
	if (e.type === 'visit') return t.events.visit;
	if (e.type === 'diaper')
		return e.data.wet && e.data.dirty
			? t.diaper.both
			: e.data.dirty
				? t.diaper.dirty
				: t.diaper.wet;
	return t.types[e.type];
}

export function eventDetail(e: BabyEvent, now: Ms): string {
	const end = e.end ?? now;
	switch (e.type) {
		case 'sleep':
			return (
				(e.end === null ? `${t.events.running} · ` : '') + duration(spanMin(e.start, end) * MIN)
			);
		case 'feed': {
			const d = e.data;
			if (d.kind === 'breast') {
				// Every side that was given, also under a minute ("L 0 min", as a sleep reads "0 min").
				const parts = (['L', 'R'] as const)
					.filter((s) => d.segments.some((x) => x.side === s))
					.map(
						(s) =>
							`${s === 'L' ? t.feed.leftShort : t.feed.rightShort} ${segmentMin(d.segments, s, now)} min`
					);
				return [e.end === null && t.events.running, ...parts].filter(Boolean).join(' · ');
			}
			if (d.kind === 'bottle')
				return `${d.ml} ml · ${d.milk === 'breast' ? t.feed.breastMilk : t.feed.formula}`;
			const side =
				d.side === 'both'
					? `${t.feed.leftShort} + ${t.feed.rightShort}`
					: d.side === 'L'
						? t.feed.leftShort
						: d.side === 'R'
							? t.feed.rightShort
							: '';
			return [`${d.ml} ml`, side].filter(Boolean).join(' · ');
		}
		case 'medicine':
			return e.data.dose?.trim() ?? '';
		case 'diaper':
			return e.data.color ? t.diaper.colors[e.data.color] : '';
		case 'tummy':
			return (e.end === null ? `${t.events.running} · ` : '') + duration(tummyMs(e, now));
		case 'temp':
			return `${oneDecimal.format(Number(e.data.celsius.toFixed(1)))} °C`;
		case 'growth':
			return [
				e.data.weightG && `${grams.format(e.data.weightG)} g`,
				e.data.lengthCm && `${measure.format(e.data.lengthCm)} cm`,
				e.data.headCm && t.events.head(`${measure.format(e.data.headCm)} cm`)
			]
				.filter(Boolean)
				.join(' · ');
		case 'meal':
			return [e.data.foods?.trim(), e.data.firstTime && t.events.newFood, e.data.reaction?.trim()]
				.filter(Boolean)
				.join(' · ');
		case 'visit':
			return [
				e.data.weightG && `${grams.format(e.data.weightG)} g`,
				e.data.lengthCm && `${measure.format(e.data.lengthCm)} cm`
			]
				.filter(Boolean)
				.join(' · ');
		case 'note':
			return e.note ?? '';
		default:
			return '';
	}
}

/** A bottle or pumping is a moment, not a span. */
export const hasRange = (e: BabyEvent) =>
	e.type === 'sleep' || e.type === 'tummy' || (e.type === 'feed' && e.data.kind === 'breast');
