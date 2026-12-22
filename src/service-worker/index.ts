// Keeps the app shell on the phone so it opens without a connection (3 am,
// weak wifi). Data itself is cached and synced by Firestore, not here.
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self as sw } from '$app/service-worker';

const CACHE = `app-${version}`;
// The folder the app is served from: '/' or, with a base path, '/drimo/'. The
// worker's own file sits at its top.
const ROOT = new URL('./', sw.location.href).pathname;
const abs = (p: string) => ROOT + p.replace(/^\//, '');
// ROOT is the SPA entry (index.html); every route is rendered client-side.
const ASSETS = [...immutable, ...assets].map((f) => abs(f.path)).concat(ROOT);

sw.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
	// No automatic skipWaiting, so an open session never mixes old and new code
	// chunks. The app shows a "New version" pill; tapping it sends SKIP_WAITING
	// and the page reloads once the new worker has taken over.
});

sw.addEventListener('message', (event) => {
	if (event.data === 'SKIP_WAITING') sw.skipWaiting();
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
	);
});

// Matches by path and ignores Vary: module scripts are requested with an
// Origin header the precache request didn't have.
const cached = (path: string) =>
	caches.open(CACHE).then((cache) => cache.match(path, { ignoreVary: true }));

sw.addEventListener('fetch', (event) => {
	const req = event.request;
	const url = new URL(req.url);
	// Only our own GET requests; Firebase / Google traffic goes straight through.
	if (req.method !== 'GET' || url.origin !== sw.location.origin) return;

	if (req.mode === 'navigate') {
		// Cached shell first, so the app opens at once even on weak wifi. It
		// always matches the cached code chunks; new deploys arrive as a new
		// worker and the "New version" pill.
		event.respondWith(cached(ROOT).then((hit) => hit ?? fetch(req)));
		return;
	}

	if (ASSETS.includes(url.pathname)) {
		event.respondWith(cached(url.pathname).then((hit) => hit ?? fetch(req)));
		return;
	}

	// Anything else: network, then any cache. A worker that is installed but
	// still waiting already has the next deploy's chunks in its own cache.
	event.respondWith(
		fetch(req).catch(
			async () => (await caches.match(url.pathname, { ignoreVary: true })) ?? Response.error()
		)
	);
});

// Reminders sent by the cron (src/worker). One notification per tag (a kind,
// or one daily item), so a newer one replaces the old.
sw.addEventListener('push', (event) => {
	const m = (event.data?.json() ?? {}) as { title?: string; body?: string; tag?: string };
	event.waitUntil(
		sw.registration.showNotification(m.title ?? 'Drimo', {
			body: m.body,
			tag: m.tag,
			icon: abs('icons/icon-192.png'),
			renotify: true,
			vibrate: [200, 100, 200]
		} as NotificationOptions)
	);
});

sw.addEventListener('notificationclick', (event) => {
	event.notification.close();
	event.waitUntil(
		sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
			const open = list[0] as WindowClient | undefined;
			return open ? open.focus() : sw.clients.openWindow(ROOT);
		})
	);
});
