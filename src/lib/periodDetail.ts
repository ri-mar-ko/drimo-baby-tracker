// The week and month view of an Overview page (Sleep, Feeding, Diapers), in the
// same order as the day view (dayDetail.ts): one card with a story (numbers in
// a band, a sentence or two) and a few tiles. Pure. Averages are over nights
// and days that are over and were logged; nothing here is a target or a score.
//
// The code is split by entry type under periodDetail/: shared.ts, sleep.ts,
// feed.ts and diaper.ts. This file is the one to import from.
export type { PeriodDetail } from './periodDetail/shared';
export { sleepPeriod } from './periodDetail/sleep';
export { feedPeriod } from './periodDetail/feed';
export { diaperPeriod } from './periodDetail/diaper';
