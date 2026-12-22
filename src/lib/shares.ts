// Share links: a read-only snapshot of the report under an unguessable token.
// In the cloud they are documents in `shares`; the demo keeps them on this
// phone, so the whole flow can be tried without an account.
import { resolve } from '$app/paths';
import * as cloud from './cloud';
import type { ReportTopic } from './components/ReportView.svelte';
import { DAY } from './format';
import { t } from './i18n';
import { buildReport, type Report, type ReportLength } from './report';
import { store } from './store.svelte';
import type { BabyProfile } from './types';

const DEMO_KEY = 'drimo-demo-shares';

export interface SharedReport {
	token: string;
	createdAt: number;
	expiresAt: number;
	topics: ReportTopic[];
	baby: Pick<BabyProfile, 'name' | 'birthDate' | 'nightStartHour' | 'nightEndHour'>;
	report: Report;
}

export const TOPICS: { value: ReportTopic; label: string }[] = [
	{
		value: 'sleep',
		get label() {
			return t.types.sleep;
		}
	},
	{
		value: 'feed',
		get label() {
			return t.types.feed;
		}
	},
	{
		value: 'diaper',
		get label() {
			return t.report.topics.diaper;
		}
	},
	{
		value: 'growth',
		get label() {
			return t.types.growth;
		}
	},
	{
		value: 'notes',
		get label() {
			return t.report.topics.notes;
		}
	}
];

const demoShares = (): SharedReport[] => JSON.parse(localStorage.getItem(DEMO_KEY) ?? '[]');
const saveDemo = (list: SharedReport[]) => localStorage.setItem(DEMO_KEY, JSON.stringify(list));
const fromCloud = (s: cloud.Share & { token: string }): SharedReport => ({
	token: s.token,
	createdAt: s.createdAt,
	expiresAt: s.expiresAt.toMillis(),
	topics: s.topics as ReportTopic[],
	baby: s.baby,
	report: s.report
});

/** Topics the link doesn't include are emptied from the copy, not just hidden. */
function only(report: Report, topics: ReportTopic[]): Report {
	const r = structuredClone(report);
	const has = (t: ReportTopic) => topics.includes(t);
	if (!has('feed'))
		r.feed = {
			sessions: 0,
			perDay: null,
			breastMsPerDay: null,
			bottleMlPerDay: null,
			pump: null,
			avgGapMs: null,
			longestGap: null
		};
	if (!has('sleep')) r.sleep = { perDay: null, nightMs: null, dayMs: null, longest: null };
	if (!has('diaper')) r.diaper = { count: 0, wet: null, dirty: null, colors: [] };
	if (!has('growth'))
		r.growth = {
			inRange: [],
			latestWeight: null,
			perWeekG: null,
			perWeekSince: null,
			birthWeightG: null,
			latestLength: null,
			latestHead: null
		};
	// Notes on other entries (a diaper, a feed, a weighing) belong to their topic:
	// with any topic left out, only the plain notes stay. The label was made a
	// moment ago by buildReport, in the same language.
	if (topics.length < TOPICS.length) r.notes = r.notes.filter((n) => n.label === t.types.note);
	if (!has('notes')) {
		r.temps = [];
		r.vitaminD = { days: 0, times: [] };
		r.medicines = [];
		r.notes = [];
	}
	r.days = r.days.map((d) => ({
		...d,
		...(has('feed') ? {} : { feeds: 0, breastMs: 0, bottleMl: 0, pumpMl: 0 }),
		...(has('sleep') ? {} : { sleepMs: 0, nightSleepMs: 0, daySleepMs: 0 }),
		...(has('diaper') ? {} : { wet: 0, dirty: 0 }),
		vitaminD: has('notes') && d.vitaminD
	}));
	return r;
}

export async function createShare(
	length: ReportLength,
	topics: ReportTopic[],
	days: number
): Promise<string> {
	const now = Date.now();
	const { name, birthDate, nightStartHour, nightEndHour } = store.baby;
	const baby = { name, birthDate, nightStartHour, nightEndHour };
	// JSON round trip: Firestore takes no undefined, and the demo stores text anyway.
	const report = JSON.parse(
		JSON.stringify(only(buildReport({ events: store.live, baby: store.baby, now, length }), topics))
	) as Report;
	if (store.mode === 'cloud' && store.workspaceId)
		return cloud.createShare(
			{ wid: store.workspaceId, createdBy: store.me, createdAt: now, topics, baby, report },
			days
		);
	const token = `demo-${cloud.newToken()}`;
	saveDemo([
		...demoShares(),
		{ token, createdAt: now, expiresAt: now + days * DAY, topics, baby, report }
	]);
	return token;
}

export async function listShares(): Promise<SharedReport[]> {
	const list =
		store.mode === 'cloud' && store.workspaceId
			? (await cloud.listShares(store.workspaceId)).map(fromCloud)
			: demoShares();
	return list.toSorted((a, b) => b.createdAt - a.createdAt);
}

export async function revokeShare(token: string): Promise<void> {
	if (token.startsWith('demo-')) saveDemo(demoShares().filter((s) => s.token !== token));
	else await cloud.revokeShare(token);
}

/** Null when revoked, expired or unknown: the page says the same for all three. */
export async function getShare(token: string): Promise<SharedReport | null> {
	const found = token.startsWith('demo-')
		? (demoShares().find((s) => s.token === token) ?? null)
		: await cloud.getShare(token).then((s) => (s ? fromCloud({ ...s, token }) : null));
	return found && found.expiresAt > Date.now() ? found : null;
}

export const shareUrl = (token: string) => `${location.origin}${resolve('/shared')}?t=${token}`;
