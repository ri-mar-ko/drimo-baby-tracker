// Demo data for the mockup: ~7 days of a 3-week-old, breastfed baby,
// ending with a sleep that is running right now.
import { DAY, HOUR, MIN, isoDate, startOfDay } from './format';
// `t` is a local in demoEvents (the time), so the dictionary goes by another name.
import { t as text } from './i18n';
import {
	DEFAULT_TYPES,
	type BabyEvent,
	type BabyProfile,
	type Member,
	type Ms,
	type Side
} from './types';

// The names are getters: read in the language of the moment, not at import.
export const members: Member[] = [
	{
		id: 'u1',
		get name() {
			return text.demo.dad.name;
		},
		get initial() {
			return text.demo.dad.initial;
		}
	},
	{
		id: 'u2',
		get name() {
			return text.demo.mom.name;
		},
		get initial() {
			return text.demo.mom.initial;
		}
	}
];

export function demoProfile(now: Ms): BabyProfile {
	return {
		name: text.demo.newbornName,
		birthDate: isoDate(now - 21 * DAY),
		sex: 'm',
		feedingType: 'breast',
		weightRegained: true,
		birthWeightG: 3420,
		maxFeedGapMin: 150,
		// One daily item of the family's own, next to vitamin D.
		dailyItems: [
			{ id: 'demo-drops', name: text.demo.medicine.name, dose: text.demo.medicine.dose }
		],
		enabledTypes: [...DEFAULT_TYPES],
		nightStartHour: 21,
		nightEndHour: 7
	};
}

function rng(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
		return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
	};
}

export function demoEvents(now: Ms): BabyEvent[] {
	const r = rng(7);
	const between = (a: number, b: number) => a + r() * (b - a);
	const out: BabyEvent[] = [];
	let n = 0;
	const base = (start: Ms, end: Ms | null, by: string) => ({
		id: `demo-${n++}`,
		start,
		end,
		createdBy: by,
		createdAt: start,
		updatedAt: start
	});
	const other = (s: Side): Side => (s === 'L' ? 'R' : 'L');

	const finalFeed = now - 110 * MIN;
	let t = startOfDay(now) - 7 * DAY + 2 * HOUR;
	let side: Side = 'L';
	let lastVitaminDay = -1;
	let lastBathDay = -1;

	const pushFeed = (start: Ms, sides: 1 | 2) => {
		const a = between(8, 15) * MIN;
		const segments = [{ side, start, end: start + a }];
		if (sides === 2) {
			const s2 = start + a + MIN;
			segments.push({ side: other(side), start: s2, end: s2 + between(5, 12) * MIN });
		}
		side = other(segments[segments.length - 1].side);
		const end = segments[segments.length - 1].end;
		out.push({ ...base(start, end, 'u2'), type: 'feed', data: { kind: 'breast', segments } });
		return end;
	};

	while (t < finalFeed) {
		const hour = new Date(t).getHours();
		const night = hour >= 21 || hour < 7;
		let interval = between(night ? 165 : 140, night ? 200 : 170) * MIN;
		if (finalFeed - t < interval * 1.6) interval = finalFeed - t;

		const feedEnd = pushFeed(t, r() < 0.7 ? 2 : 1);
		const by = r() < 0.5 ? 'u1' : 'u2';
		const wet = r() < 0.85;
		const dirty = r() < 0.4;
		if (wet || dirty) {
			out.push({
				...base(feedEnd + 3 * MIN, null, by),
				end: feedEnd + 3 * MIN,
				type: 'diaper',
				data: { wet, dirty, color: dirty ? 'yellow' : undefined }
			});
		}

		let awake = between(night ? 10 : 20, night ? 20 : 45) * MIN;
		const day = Math.floor(startOfDay(t) / DAY);
		if (!night && r() < 0.45) {
			const ts = feedEnd + 8 * MIN;
			const len = Math.round(between(3, 7)) * MIN;
			out.push({ ...base(ts, ts + len, 'u1'), type: 'tummy', data: {} });
			awake = Math.max(awake, 8 * MIN + len + 5 * MIN);
		}
		if (!night && hour >= 9 && day !== lastVitaminDay) {
			lastVitaminDay = day;
			out.push({ ...base(feedEnd + MIN, feedEnd + MIN, 'u1'), type: 'vitaminD', data: {} });
		}
		if (hour >= 18 && hour < 21 && day !== lastBathDay && day % 2 === 0) {
			lastBathDay = day;
			out.push({ ...base(feedEnd + 5 * MIN, feedEnd + 20 * MIN, 'u1'), type: 'bath', data: {} });
			awake = Math.max(awake, 30 * MIN);
		}

		const sleepStart = feedEnd + awake;
		const sleepEnd = t + interval - between(4, 15) * MIN;
		if (sleepEnd - sleepStart > 15 * MIN) {
			out.push({
				...base(sleepStart, sleepEnd, by),
				type: 'sleep',
				data: { wokeBy: r() < 0.55 ? 'self' : 'us' }
			});
		}
		t += interval;
	}

	// Weight checks: typical early dip, back to birth weight around day 10.
	const birth = now - 21 * DAY;
	for (const [day, weightG, lengthCm, headCm] of [
		[0, 3420, 50, 34.5],
		[3, 3240, undefined, undefined],
		[7, 3330, undefined, undefined],
		[11, 3460, 51, 35],
		[18, 3720, 52, 35.5]
	] as const) {
		const at = startOfDay(birth) + day * DAY + 10 * HOUR;
		if (at > now) continue;
		out.push({ ...base(at, at, 'u2'), type: 'growth', data: { weightG, lengthCm, headCm } });
	}

	// Pumping (not a feed) and a medicine, yesterday and this morning.
	for (const [ago, ml, side] of [
		[DAY + 3 * HOUR, 80, 'L'],
		[3 * HOUR + 20 * MIN, 60, 'both']
	] as const) {
		const at = now - ago;
		out.push({ ...base(at, at, 'u2'), type: 'feed', data: { kind: 'pump', ml, side } });
	}
	for (const ago of [DAY + 5 * HOUR, 5 * HOUR]) {
		const at = now - ago;
		out.push({
			...base(at, at, 'u1'),
			type: 'medicine',
			data: { name: text.demo.medicine.name, dose: text.demo.medicine.dose }
		});
	}

	// Current state: fed 1h50m ago, then a wet diaper, asleep for 1h20m.
	const feedEnd = pushFeed(finalFeed, 2);
	out.push({
		...base(feedEnd + 2 * MIN, feedEnd + 2 * MIN, 'u1'),
		type: 'diaper',
		data: { wet: true, dirty: false }
	});
	out.push({ ...base(now - 80 * MIN, null, 'u1'), type: 'sleep', data: {} });
	out[out.length - 3].note = text.demo.feedNote;

	return out;
}

export type DemoKind = 'newborn' | 'older' | 'empty';
const demoKind = (value: DemoKind) => ({
	value,
	get label() {
		return text.demo.kinds[value];
	}
});
export const DEMO_KINDS: { value: DemoKind; label: string }[] = [
	demoKind('newborn'),
	demoKind('older'),
	demoKind('empty')
];

/** A 7-month-old on breast and bottle, with naps, nights and no feed limit. */
export function olderProfile(now: Ms): BabyProfile {
	return {
		...demoProfile(now),
		name: text.demo.olderName,
		sex: 'f',
		birthDate: isoDate(now - 214 * DAY),
		feedingType: 'mixed',
		birthWeightG: 3280,
		maxFeedGapMin: 240,
		feedLimit: 'off',
		nightStartHour: 19,
		nightEndHour: 7
	};
}

/** Five weeks of an older baby's days: a night with a wake-up or two and three naps. */
export function olderEvents(now: Ms): BabyEvent[] {
	const r = rng(11);
	const between = (a: number, b: number) => a + r() * (b - a);
	const out: BabyEvent[] = [];
	let n = 0;
	const add = (e: Record<string, unknown> & { start: Ms; end: Ms | null }, by = 'u2') => {
		if (e.start > now) return;
		const end = e.end !== null && e.end > now ? null : e.end;
		// Only a sleep may still be running; anything else simply hasn't happened yet.
		if (end === null && e.type !== 'sleep') return;
		out.push({
			...e,
			end,
			id: `demo-${n++}`,
			createdBy: by,
			createdAt: e.start,
			updatedAt: e.start
		} as BabyEvent);
	};
	const at = (day: Ms, h: number, jitterMin = 20) =>
		day + h * HOUR + Math.round(between(-jitterMin, jitterMin)) * MIN;
	let side: Side = 'L';
	const today = startOfDay(now);

	for (let d = 35; d >= 0; d--) {
		const day = today - d * DAY;
		// The night that ends this morning: bedtime the evening before, one or two wake-ups.
		const bed = at(day - DAY, 19.5, 25);
		const up = at(day, 6.5, 25);
		const wakes = r() < 0.6 ? [at(day, 1.5, 60)] : [at(day - DAY, 23.5, 40), at(day, 3.5, 40)];
		let from = bed;
		for (const w of wakes) {
			add({ type: 'sleep', start: from, end: w, data: { wokeBy: 'self' } });
			const len = Math.round(between(8, 14)) * MIN;
			add({
				type: 'feed',
				start: w + 3 * MIN,
				end: w + 3 * MIN + len,
				data: { kind: 'breast', segments: [{ side, start: w + 3 * MIN, end: w + 3 * MIN + len }] }
			});
			side = side === 'L' ? 'R' : 'L';
			from = w + 3 * MIN + len + 5 * MIN;
		}
		add({ type: 'sleep', start: from, end: up, data: { wokeBy: 'self' } });

		// Three naps; the last one short.
		for (const [h, min] of [
			[9, 70],
			[12.75, 95],
			[16.25, 35]
		]) {
			const start = at(day, h, 20);
			add({
				type: 'sleep',
				start,
				end: start + Math.round(between(min - 15, min + 20)) * MIN,
				data: { wokeBy: r() < 0.7 ? 'self' : 'us' }
			});
		}
		// Milk: breast in the morning and evening, bottles in between.
		for (const h of [7, 18.75]) {
			const start = at(day, h, 15);
			const len = Math.round(between(8, 15)) * MIN;
			add({
				type: 'feed',
				start,
				end: start + len,
				data: { kind: 'breast', segments: [{ side, start, end: start + len }] }
			});
			side = side === 'L' ? 'R' : 'L';
		}
		for (const h of [10.75, 14.75]) {
			const start = at(day, h, 20);
			add({
				type: 'feed',
				start,
				end: start,
				data: { kind: 'bottle', ml: 120 + Math.round(between(0, 6)) * 10, milk: 'formula' }
			});
		}
		for (const h of [7.3, 9.5, 11.5, 14, 16.5, 18.3]) {
			const start = at(day, h, 30);
			const dirty = r() < 0.3;
			add(
				{ type: 'diaper', start, end: start, data: { wet: true, dirty } },
				r() < 0.5 ? 'u1' : 'u2'
			);
		}
		if (d % 2 === 0) {
			const start = at(day, 18.2, 10);
			add({ type: 'bath', start, end: start + 15 * MIN, data: {} }, 'u1');
		}
	}
	const birth = startOfDay(now - 214 * DAY);
	for (const [day, weightG, lengthCm, headCm] of [
		[0, 3280, 50, 34],
		[30, 4150, 54, 36.5],
		[62, 5100, 57.5, 38.5],
		[93, 5900, 60.5, 40],
		[125, 6600, 63, 41.2],
		[155, 7150, 65, 42.1],
		[186, 7600, 66.5, 42.8],
		[207, 7850, 67.5, 43.2]
	] as const) {
		const start = birth + day * DAY + 10 * HOUR;
		add({ type: 'growth', start, end: start, data: { weightG, lengthCm, headCm } });
	}
	return out;
}

export function demoData(kind: DemoKind, now: Ms): { events: BabyEvent[]; baby: BabyProfile } {
	if (kind === 'older') return { events: olderEvents(now), baby: olderProfile(now) };
	if (kind === 'empty')
		return {
			events: [],
			baby: {
				...demoProfile(now),
				name: text.demo.placeholderName,
				birthDate: isoDate(now - 2 * DAY),
				dailyItems: []
			}
		};
	return { events: demoEvents(now), baby: demoProfile(now) };
}
