// Journal filter: one type at a time, or the rarer types together.
import { t } from './i18n';
import type { BabyEvent, EventType } from './types';

export type JournalFilter = 'sleep' | 'feed' | 'diaper' | 'tummy' | 'other';

export const JOURNAL_FILTERS: { value: JournalFilter; label: string; icon: EventType | 'more' }[] =
	[
		{
			value: 'sleep',
			get label() {
				return t.types.sleep;
			},
			icon: 'sleep'
		},
		{
			value: 'feed',
			get label() {
				return t.types.feed;
			},
			icon: 'feed'
		},
		{
			value: 'diaper',
			get label() {
				return t.events.filters.diaper;
			},
			icon: 'diaper'
		},
		{
			value: 'tummy',
			get label() {
				return t.events.filters.tummy;
			},
			icon: 'tummy'
		},
		{
			value: 'other',
			get label() {
				return t.events.filters.other;
			},
			icon: 'more'
		}
	];

const CORE: EventType[] = ['sleep', 'feed', 'diaper', 'tummy'];

export function matchesFilter(e: BabyEvent, f: JournalFilter | null): boolean {
	if (f === null) return true;
	return f === 'other' ? !CORE.includes(e.type) : e.type === f;
}
