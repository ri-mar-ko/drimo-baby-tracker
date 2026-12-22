// The day view of an Overview page (Sleep, Feeding, Diapers), under the hero:
// what is true right now (rows), one card with a story (three numbers and a
// sentence), and a few tiles. Pure: the page passes what it knows from the
// store. Everything here is counted from the baby's own entries; the only
// outside numbers are the age tables the page hands in.
//
// The code is split by entry type under dayDetail/: shared.ts, sleep.ts,
// feed.ts and diaper.ts. This file is the one to import from.
export type { Fact, Story } from './dayDetail/shared';
export {
	ago,
	arrow,
	fmt1,
	longSpan,
	median,
	quantile,
	range,
	spansEmptyDay,
	to5,
	when
} from './dayDetail/shared';
export type { SleepNow } from './dayDetail/sleep';
export { nightStretchLine, sleepRows, sleepTiles } from './dayDetail/sleep';
export type { FeedNow } from './dayDetail/feed';
export { feedAmounts, feedRows, feedStory, feedTiles, gapsOf, sideFoot } from './dayDetail/feed';
export { diaperRows, diaperTiles } from './dayDetail/diaper';
