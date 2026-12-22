// Gentle, rule-based nudges shown on Home. General guidance only, never a
// diagnosis. Every rule checks that the parents are actually logging the
// relevant thing, so missing entries don't turn into scary messages.
//
// Sources: AAP / HealthyChildren.org (fever under 3 months, stool colour),
// NHS "Signs your baby is getting enough milk" (wet/dirty nappies), Mayo
// Clinic (back to birth weight by ~2 weeks).
import { DAY, addDays, HOUR, MIN, ageDays, dayHint, duration, startOfDay, time } from '../format';
import { numberFormatter, t } from '../i18n';
import { startsAtNight } from '../sleepNight';
import type { BabyEvent, FeedingType, Ms, Sex } from '../types';
import { DIAPER_TARGETS_UNTIL_DAYS, diaperTargets } from './tables';

/** Meconium is normal up to here (day of life 5); black later is a red flag. */
export const BLACK_STOOL_FROM_DAY = 5;
/** A weighing older than this says nothing about the weight now. */
export const WEIGHT_FRESH_DAYS = 14;

/** A temperature with one decimal: "38.2" / "38,2". */
const oneDecimal = numberFormatter({ minimumFractionDigits: 1, maximumFractionDigits: 1 });

export type AlertLevel = 'urgent' | 'warn' | 'info';

export interface Alert {
	/** Stable per day, so a dismissal lasts for that day only. */
	id: string;
	level: AlertLevel;
	title: string;
	text: string;
}

export interface AlertInput {
	events: BabyEvent[];
	now: Ms;
	birthDate: string;
	weightRegained: boolean;
	/** From the profile; else the first weighing stands in for it. */
	birthWeightG?: number;
	/** Start of the most recent feed and the effective feed limit (minutes). */
	lastFeedStart: Ms | null;
	feedGapMin: number;
	sleeping: boolean;
	/** For the gendered words; masculine while unset. */
	sex?: Sex;
	/** Formula-only families are told to offer a feed, not the breast. */
	feedingType?: FeedingType;
	/** Night hours, so a night sleep isn't read as a dry stretch; 21–7 when left out. */
	nightStartHour?: number;
	nightEndHour?: number;
}

export function alerts(i: AlertInput): Alert[] {
	const out: Alert[] = [];
	const today = startOfDay(i.now);
	const age = ageDays(i.birthDate, i.now);
	// Oldest first, whatever order the caller keeps them in.
	const live = i.events
		.filter((e) => !e.deleted && e.start <= i.now)
		.toSorted((a, b) => a.start - b.start);
	const since = (ms: Ms) => live.filter((e) => e.start >= i.now - ms);
	const day = (d: Ms) => live.filter((e) => e.start >= d && e.start < addDays(d, 1));
	const key = (name: string) => `${name}-${today}`;
	const say = t.alerts;

	// Fever under 3 months: call straight away (AAP: 38 °C / 100.4 °F). The
	// highest reading of the last 24 h, so a later normal one doesn't hide it:
	// under 3 months a single 38 °C is the reason to call.
	let fever: { celsius: number; at: Ms } | null = null;
	for (const e of since(24 * HOUR))
		if (e.type === 'temp' && e.data.celsius >= 38 && e.data.celsius >= (fever?.celsius ?? 0))
			fever = { celsius: e.data.celsius, at: e.start };
	if (fever) {
		const day = dayHint(fever.at, i.now);
		const title = say.fever.title(
			oneDecimal.format(Number(fever.celsius.toFixed(1))),
			day,
			time(fever.at)
		);
		// Say why it stays after a lower reading.
		const highest = since(24 * HOUR).some((e) => e.type === 'temp' && e.start > fever!.at);
		out.push(
			age < 91
				? {
						id: key('fever'),
						level: 'urgent',
						title,
						text: say.fever.under3Months(highest)
					}
				: {
						// After 3 months the rules differ by country and by how the child
						// looks: the reading and a plain pointer to the doctor, nothing more.
						id: key('fever'),
						level: 'info',
						title,
						text: say.fever.later(highest)
					}
		);
	}

	// Stool colour red flags in the last 3 days.
	const stools = since(3 * DAY).filter((e) => e.type === 'diaper');
	if (stools.some((e) => e.type === 'diaper' && e.data.color === 'pale')) {
		out.push({
			id: key('pale'),
			level: 'urgent',
			title: say.pale.title,
			text: say.pale.text
		});
	}
	if (stools.some((e) => e.type === 'diaper' && e.data.color === 'red')) {
		out.push({
			id: key('blood'),
			level: 'urgent',
			title: say.blood.title,
			text: say.blood.text
		});
	}

	// Black after the first days (AAP): meconium is over by then.
	if (
		stools.some(
			(e) =>
				e.type === 'diaper' &&
				e.data.color === 'meconium' &&
				ageDays(i.birthDate, e.start) >= BLACK_STOOL_FROM_DAY
		)
	) {
		out.push({
			id: key('black'),
			level: 'warn',
			title: say.black.title,
			text: say.black.text
		});
	}

	const diapers = live.filter((e) => e.type === 'diaper');
	const loggingDiapers = since(2 * DAY).some((e) => e.type === 'diaper');

	// Yesterday below the wet-diaper minimum for that day of life. Only for a
	// family that logs wet diapers at all: one logged since the day before yesterday.
	const yesterday = addDays(today, -1);
	const yDiapers = day(yesterday).filter((e) => e.type === 'diaper');
	const loggingWet = live.some(
		(e) => e.type === 'diaper' && e.data.wet && e.start >= addDays(today, -2)
	);
	const yAge = age - 1;
	if (yAge >= 1 && yDiapers.length > 0 && loggingWet) {
		const wet = yDiapers.filter((e) => e.type === 'diaper' && e.data.wet).length;
		const target = diaperTargets(yAge + 1).wet;
		if (target > 0 && wet < target) {
			out.push({
				id: key('wet-yesterday'),
				level: 'warn',
				title: say.wetYesterday.title,
				text: say.wetYesterday.text({ wet, target, sex: i.sex })
			});
		}
	}

	// Long stretch without a wet diaper (from day 5). AAP: fewer than one in
	// 8 h; from 3 months nights get long, so NHS's 12 h. Night sleep doesn't
	// count (many parents don't change a sleeping baby): quiet while it runs,
	// and the time it took is left out of the stretch afterwards.
	const lastWet = diapers.filter((e) => e.type === 'diaper' && e.data.wet).at(-1)?.start;
	const dryLimit = (age < 91 ? 8 : 12) * HOUR;
	const nightSleeps = live.filter(
		(e) =>
			e.type === 'sleep' &&
			startsAtNight(e.start, i.nightStartHour ?? 21, i.nightEndHour ?? 7) &&
			(e.end === null || lastWet === undefined || e.end > lastWet)
	);
	const nightRunning = nightSleeps.some((e) => e.end === null);
	const slept =
		lastWet === undefined
			? 0
			: nightSleeps.reduce(
					(ms, e) => ms + Math.max(0, Math.min(e.end ?? i.now, i.now) - Math.max(e.start, lastWet)),
					0
				);
	if (
		age >= 5 &&
		age < DIAPER_TARGETS_UNTIL_DAYS &&
		loggingDiapers &&
		lastWet !== undefined &&
		!nightRunning &&
		i.now - lastWet - slept > dryLimit
	) {
		out.push({
			id: key('no-wet'),
			level: 'warn',
			title: say.noWet.title(duration(i.now - lastWet)),
			text: say.noWet.text({ formula: i.feedingType === 'formula', sex: i.sex })
		});
	}

	// No poop for a day in the first weeks (NHS: at least 2 a day early on).
	const lastDirty = diapers.filter((e) => e.type === 'diaper' && e.data.dirty).at(-1)?.start;
	if (
		age >= 4 &&
		// Day 42 is where the stage notice says poop is no longer watched.
		age < 42 &&
		loggingDiapers &&
		lastDirty !== undefined &&
		// Formula-fed babies may go 1 to 2 days (AAP).
		i.now - lastDirty > (i.feedingType === 'formula' ? 2 : 1) * DAY
	) {
		out.push({
			id: key('no-dirty'),
			level: 'warn',
			title: say.noDirty.title({ span: duration(i.now - lastDirty), sex: i.sex }),
			text: say.noDirty.text
		});
	}

	// Feed overdue while awake (the live sleep card handles the asleep case).
	if (!i.sleeping && i.lastFeedStart !== null) {
		const late = i.now - (i.lastFeedStart + i.feedGapMin * MIN);
		if (late > 30 * MIN) {
			out.push({
				id: `late-${i.lastFeedStart}`,
				level: 'info',
				title: say.feedLate.title(duration(late)),
				text: say.feedLate.text
			});
		}
	}

	// Birth weight by ~2 weeks.
	const weighings = live.filter((e) => e.type === 'growth' && !!e.data.weightG);
	const weights = weighings.map((e) => (e.type === 'growth' ? e.data.weightG! : 0));
	// Only a recent weighing shows the baby is still under: an old one asks instead.
	const fresh =
		weighings.length > 0 &&
		i.now - weighings[weighings.length - 1].start <= WEIGHT_FRESH_DAYS * DAY;
	const birth = i.birthWeightG ?? weights[0];
	const last = weights[weights.length - 1];
	const weighed = weights.length >= (i.birthWeightG ? 1 : 2);
	if (!i.weightRegained && weighed && last >= birth) {
		// With a birth weight in the profile, the stage notice takes this over.
		// Without it the first weighing stands in, so it is a question, not a fact.
		if (!i.birthWeightG)
			out.push({
				id: key('regained'),
				level: 'info',
				title: say.regainedTitle,
				text: say.regainedFirst
			});
	} else if (!i.weightRegained && weighed && fresh) {
		if (age >= 14)
			out.push({
				id: key('not-regained'),
				level: 'info',
				title: say.notRegained.title,
				text: say.notRegained.text
			});
	} else if (!i.weightRegained && age >= 21) {
		// Nothing weighed lately, nobody confirmed: without this the newborn limit would
		// stay for good. Asked at 3 and again at 6 weeks, each dismissed once.
		out.push({
			id: `ask-weight-${age >= 42 ? 42 : 21}`,
			level: 'info',
			title: say.regainedTitle,
			text: say.askWeight(i.sex)
		});
	}

	const order: Record<AlertLevel, number> = { urgent: 0, warn: 1, info: 2 };
	return out.sort((a, b) => order[a.level] - order[b.level]);
}
