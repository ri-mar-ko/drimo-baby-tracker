# How Drimo is built

This page is a tour of the code for someone who is about to change it: a developer or a coding agent. It says where things live, how the data is shaped, how two phones stay in sync, and which rules protect the data. The setup steps are in the [README](../README.md), and the ways to host Drimo are in [Ways to run Drimo](ways-to-run.md).

Drimo is a static single-page app (SvelteKit and Svelte 5, Tailwind). It has no server of its own. In a family, the data lives in Firestore with an offline cache on each phone, and people sign in with Google. A Cloudflare Worker serves the built files and runs a cron that sends push reminders. Without any Firebase config the app still runs, in demo mode.

## Map of the source tree

| Where                                         | What is there                                                                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [`src/lib`](../src/lib)                       | The app's logic as plain TypeScript modules, each next to its tests: the store, sync, stats, reports, reminders, formatting.        |
| [`src/lib/guidance`](../src/lib/guidance)     | Age-based numbers and the rules built on them: tables, stages, suggestions, Home alerts, WHO growth curves.                         |
| [`src/lib/components`](../src/lib/components) | Svelte components. `home/` is the Home screen, `sheets/` the add and edit sheets per entry type, `charts/` the charts, `ui/` parts. |
| [`src/lib/i18n`](../src/lib/i18n)             | The text of the app, one folder per language (`en`, `sk`), one file per area.                                                       |
| [`src/routes`](../src/routes)                 | The pages: Home, Journal, Overview per type, Growth, Profile, Settings, the report, `/join` and `/shared`.                          |
| [`src/worker`](../src/worker)                 | The Cloudflare Worker: serves the static build and, every minute, sends the reminders that are due.                                 |
| [`src/service-worker`](../src/service-worker) | The browser's service worker: keeps the app's files on the phone so it opens offline, and shows push notifications.                 |
| [`tests/rules`](../tests/rules)               | Tests of `firestore.rules` against the Firestore emulator.                                                                          |
| [`scripts`](../scripts)                       | `i18n-check.mjs` (no Slovak text outside the Slovak dictionary) and `vapid-keys.mjs` (makes the push key pair).                     |
| [`static`](../static)                         | Icons and the web app manifest, one copy per language.                                                                              |
| [`docs/research`](research)                   | The research behind the age-based numbers, with sources.                                                                            |
| [`firestore.rules`](../firestore.rules)       | Who may read and write what in Firestore.                                                                                           |

Modules import each other as `#lib/…` (the `imports` field in [`package.json`](../package.json)) or by relative path.

**Read these first:**

1. [`types.ts`](../src/lib/types.ts): the entry (`BabyEvent`) and the profile (`BabyProfile`).
2. [`store.svelte.ts`](../src/lib/store.svelte.ts): the one store every screen reads and writes.
3. [`cloud.ts`](../src/lib/cloud.ts): everything that talks to Firestore.
4. [`firestore.rules`](../firestore.rules): the access rules, with the document shapes in its header comment.
5. [`+layout.svelte`](../src/routes/+layout.svelte): the app shell, and where reminders are published.
6. [`i18n.ts`](../src/lib/i18n.ts): how text is looked up.

## Data model

### Collections

| Document                       | Fields                                                                   | Written by                      |
| ------------------------------ | ------------------------------------------------------------------------ | ------------------------------- |
| `install/main`                 | `owner`, `workspace`                                                     | Whoever starts the family, once |
| `users/{uid}`                  | `workspaceId`, `name`, `email`                                           | The account itself              |
| `workspaces/{wid}`             | `name`, `createdBy`, `memberIds`, `members`, `baby`, `lastInvite`        | Parents; a person joining       |
| `workspaces/{wid}/invites/{c}` | `createdBy`, `role`, `expiresAt`                                         | Parents                         |
| `workspaces/{wid}/events/{id}` | The entry (see below), plus `syncedAt`                                   | Parents and carers              |
| `push/{wid}`                   | `basis`, `items`, `devices`, `sent`, `cron`                              | The phones; the cron            |
| `shares/{token}`               | `wid`, `createdBy`, `createdAt`, `expiresAt`, `topics`, `baby`, `report` | Parents                         |

A "workspace" in the code is a family. `users/{uid}.workspaceId` points an account at its family; the removed person's phone sets it to `null` once a parent has removed them. `members` maps each account id to `{ name, initial, role }`, and `memberIds` holds the same ids as an array, which the rules use for the membership checks and the member cap. `baby` is the profile. `lastInvite` is the code of the invitation used by the latest join (see [Access rules](#access-rules)).

`push/{wid}` and `shares/{token}` are top-level collections, not under the workspace: the cron lists every `push` document in one request, and a report link must be readable without an account.

### Entries

Every entry is a `BabyEvent` ([`types.ts`](../src/lib/types.ts)):

| Field                    | Meaning                                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `id`                     | A random UUID made on the phone; also the Firestore document id.                                                      |
| `type`, `data`           | One of twelve types (`sleep`, `feed`, `diaper`, `tummy`, `medicine`, …), each with its own `data`.                    |
| `start`, `end`           | Epoch milliseconds. `end: null` means a timer that is still running.                                                  |
| `note`                   | Optional free text.                                                                                                   |
| `createdBy`, `createdAt` | Who added it and when. The rules never let `createdBy` change.                                                        |
| `updatedAt`, `updatedBy` | When it last changed (the phone's clock), and who changed it last, once someone other than the author has changed it. |
| `deleted`                | `true` for a deleted entry. Deletes are soft.                                                                         |
| `syncedAt`               | Only in Firestore: a server timestamp set on every write. The sync listener queries on it.                            |

**A running timer is shared.** A sleep, a breastfeed or tummy time that has started is an entry with `end: null`. Every phone in the family sees the same running entry and can stop it. A breastfeed keeps its sides in `data.segments`; the side that is running has `end: null`. Tummy time keeps a pause in `data.pausedAt` and `data.pausedMs`.

**Deletes are soft.** Deleting sets `deleted: true`, and the rules refuse a real delete. That way a delete reaches the other phones through the same listener as any other change, and undo is a normal update. `store.live` is the list without deleted entries.

### The profile

`BabyProfile` ([`types.ts`](../src/lib/types.ts)) is stored as `baby` in the workspace document and is shared by the whole family. It holds the name, birth date and feeding type, the parents' own feed limits (`maxFeedGapMin`, `feedLimit`, `maxFeedGapNightMin`), the nap cap and morning wake time, the night hours, the entry types that are switched on (`enabledTypes`), the family's daily items, the avatar, and a few flags such as `weightRegained` and `mobile`.

### Old phones must keep working

A phone may run an older version of the app for days: it was offline, or nobody reopened it. So a change to the data model must not break it. **New fields are optional and default to the old behaviour.** Examples from the code:

- A member without `role` is a parent, in the app ([`store.svelte.ts`](../src/lib/store.svelte.ts)) and in the rules (`roleIn()`).
- A missing `maxFeedGapNightMin` means the night limit is the same as the day.
- A reminder without `texts`, or a phone without `lang`, gets the text of the phone that planned it ([`due.ts`](../src/worker/due.ts)).

When you add a field, write down in a comment in `types.ts` what its absence means.

## The store and the two modes

[`store.svelte.ts`](../src/lib/store.svelte.ts) exports one `store`. Screens read its state (`events`, `live`, `baby`, `members`, the running timers, derived numbers) and call its methods (`add`, `edit`, `update`, `remove`, `startSleep`, `startSide`, `finishFeed`, `saveProfile`, …). Every mutation changes the local state first, so the screen updates at once, and then saves:

| Mode    | Entered by                 | Where data lives                                            | Members                     |
| ------- | -------------------------- | ----------------------------------------------------------- | --------------------------- |
| `demo`  | `store.useDemo()`          | `localStorage`, key `drimo-demo-data` (entries and profile) | Made-up ones from `mock.ts` |
| `cloud` | `store.useCloud(wid, uid)` | Firestore, through [`cloud.ts`](../src/lib/cloud.ts)        | From the workspace document |

The demo data comes from [`mock.ts`](../src/lib/mock.ts). In the demo, the role can be switched to see the app as a carer or a viewer (`demoRole`). Report links in the demo are kept on the phone ([`shares.ts`](../src/lib/shares.ts)).

The store also enforces roles for a friendly message: `canLog` (parent or carer) and `canManage` (parent only). A refused profile change is put back to the last saved copy. The real protection is in the rules.

### The session

[`session.svelte.ts`](../src/lib/session.svelte.ts) decides which mode the store is in. Its `status` is one of:

| Status           | Meaning                                                                               |
| ---------------- | ------------------------------------------------------------------------------------- |
| `loading`        | Waiting for Firebase to say who is signed in.                                         |
| `signedOut`      | Nobody is signed in, or there is no Firebase config (`.env`), so only the demo works. |
| `needsWorkspace` | Signed in, but the account has no family yet (or was removed from one).               |
| `ready`          | In a family; the store is in `cloud` mode.                                            |
| `demo`           | Looking at the demo.                                                                  |

After sign-in, the session first tries the family remembered on this phone (`drimo-wid-<uid>`), so the app starts at once, also offline. Otherwise it reads `users/{uid}`. If that read fails for a reason other than the rules, `loadFailed` is set, and the app offers to try again instead of creating a new family that would strand the old one. When the rules start to refuse the family's data (a parent removed this person), the store calls `session.removed()`, which forgets the family on this phone and in `users/{uid}`.

### What is per phone and what is shared

Shared through Firestore: the entries, the profile (including feed limits, night hours, entry types and daily items), the members and their roles, the planned reminders and the report links.

Per phone, in `localStorage`:

| Key                                                                                       | What                                                             |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `drimo-lang`                                                                              | The language                                                     |
| `drimo-theme`, `drimo-dark-hours`                                                         | Light, dark or auto, and this phone's own dark hours             |
| `drimo-home-layout`, `drimo-hide-declined`                                                | Order and visibility of the Home widgets                         |
| `drimo-detail-layout`                                                                     | Order and visibility of the cards on the Overview pages          |
| `drimo-journal-newest-first`                                                              | Journal sort order                                               |
| `drimo-push`                                                                              | This phone's device id, whether reminders are on, its lead times |
| `drimo-dismissed`, `drimo-offers-declined`, `drimo-stage-seen`, `drimo-first-steps-<wid>` | Cards and offers already seen or dismissed                       |
| `drimo-wid-<uid>`, `drimo-synced-<wid>`                                                   | The remembered family and the sync watermark                     |
| `drimo-demo`, `drimo-demo-data`, `drimo-demo-shares`                                      | Demo mode and its data                                           |

Each parent arranges their own Home and picks their own language and theme; none of that reaches the other phone.

## Sync and offline

Firestore is set up with a persistent local cache ([`firebase.ts`](../src/lib/firebase.ts)). Writes go to the cache at once and are queued while offline. The store never waits for them (`#commit` in the store); a failed write shows a toast.

### Reading: cache first, then only what is new

The free Firestore plan counts every document read. A plain listener on all entries would read every entry again each time the app opens, and the number of entries grows every day. So `cloud.connect()` works in two steps:

1. Load all entries from the local cache (`getDocsFromCache`). This costs no reads.
2. Listen only for entries whose `syncedAt` is newer than what this phone already has from the server, minus one minute of overlap for clock rounding.

The starting point is the lower of two values: the per-phone watermark `drimo-synced-<wid>` and the newest `syncedAt` in the cache. The cache value matters when the browser has cleared the cache: then the listener reads everything again. The watermark is moved forward only from snapshots that came from the server, and only by documents without pending writes. A write queued offline gets its server time when it is sent, which can be newer than the partner's entries that have not arrived yet, so it must not move the watermark.

The workspace document (profile and members) has its own plain listener; it is one document.

### Combining changes

[`merge.ts`](../src/lib/merge.ts) holds the pure functions:

- **Last writer wins, per entry.** `mergeEvents` upserts by `id`; the version with the newer (or equal) `updatedAt` wins.
- **Field patches for running timers.** Both phones may touch a running breastfeed at the same time: one switches sides while the other taps "Done". So timer changes go through `cloud.patchEvent`, which writes only the named fields plus `updatedAt`. "Done" writes only `end`; a side switch writes only `data`. If a side is still open on an ended feed, `closeSegments` ends it with the feed. Tummy time pause and resume write only `data` too.
- **Duplicate timers.** If both parents start the same kind of timer (for example both tap sleep while offline), `duplicateTimers` keeps the one that started first. Each phone deletes only its own losing timers, so all phones end up with the same one, and the person sees a toast.
- **Profile patches by key.** `profilePatch` compares the profile with the last copy known to be saved and returns only the changed and removed keys. `cloud.putProfile` writes them as `baby.<key>` field paths. A phone that was offline therefore does not put back the other parent's older settings. The unit is a top-level key: `dailyItems`, for example, is written as a whole.

## Access rules

[`firestore.rules`](../firestore.rules) is the only thing that stands between the data and the internet: the web config in `.env` is public. It is published as it is; no installation edits it.

**One family per installation.** The first person who signs in and sets up a baby starts the family. The same batched write creates `install/main` (`{ owner, workspace }`), and that document can be written only once, so nobody can start a second family in the project. Everyone else gets in with an invitation link from a parent. An account that signs in without one sees "Ask for an invitation" instead of the setup (`session.started`, from `cloud.familyStarted`). To start over, delete the `install` collection in the Firebase console.

Being signed in (`signedIn()`) also means having a verified e-mail address.

**Roles.** Each member has one of three roles. A member without a role is a parent.

| Role     | Can do                                                                          |
| -------- | ------------------------------------------------------------------------------- |
| `parent` | Everything: entries, the profile, members and roles, invitations, report links. |
| `carer`  | Add and edit entries. No settings, no export, no inviting.                      |
| `viewer` | Read only.                                                                      |

The rules allow at most 8 members; the app keeps the split of at most 2 parents and 6 others (`MAX_PARENTS`, `MAX_OTHERS` in `types.ts`).

**By document:**

- `install/main`: anyone signed in can see that it exists; it is created once, with the family, and never changed.
- `users/{uid}`: only that account reads it. It is written only together with starting or joining the family it points to, so a stranger who signs in stores nothing; a removed member sets it to `null`.
- `workspaces/{wid}`: members read. Creating is possible once per installation (see above), and the creator must be the only member, as a parent. An update is either a parent's edit or a join. A parent edits the profile, roles and member list, but cannot add people (only invitations do), cannot remove or demote the person who started the family, and cannot remove or demote themselves, so a family always has a parent. No deletes.
- `workspaces/{wid}/invites/{code}`: only parents read and create them. The code is the secret. An invitation names a role and expires within 8 days (the app uses 7). A parent deletes one to take it back; a join uses it up.
- **Joining** is one batched write ([`joinWorkspace`](../src/lib/cloud.ts)): it adds the person to `memberIds` and `members` with the invitation's role, sets `lastInvite` to the code, deletes the invitation and points `users/{uid}` at the family. The rules accept the join only if the invitation existed, has not expired, has the same role, and is gone after the write. So one link admits one person, and a removed member cannot walk back in with it.
- `workspaces/{wid}/events/{id}`: members read; parents and carers create and update. `createdBy` must be the writer, except that a parent may save an entry under another member's id (that is how a restore keeps who logged what), and it can never change. `syncedAt` must be the server's time and the basic fields must have their types (`validEvent` in the rules). No deletes.
- `push/{wid}`: members read. Parents and carers write the reminder plan (`items`, `basis`) and `devices`; a viewer may write only `devices`, where their own phone's subscription lives. Nobody but the cron writes `sent` and `cron`. A plan with a lower `basis` than the stored one is refused, and so is one dated more than a day ahead. At most 16 phones; a phone leaves the list when its reminders are switched off, when its subscription ends, or when its owner is removed from the family. A known limit, noted in the file: `devices` is one map, so any member could overwrite another phone's subscription.
- `shares/{token}`: a report link. Anyone with the token can read that one document until it expires; only the family's parents can list, create and delete them. A link lives at most 31 days, and it is a snapshot: there are no updates.

The cron in the Worker signs in as a service account, which the rules do not apply to.

### Testing the rules and running against emulators

- `pnpm test:rules` runs [`tests/rules/firestore.test.ts`](../tests/rules/firestore.test.ts) in the Firestore emulator ([`vitest.rules.config.ts`](../vitest.rules.config.ts)). It is not part of `pnpm test`. It needs Java 25 or newer. Change the rules and their tests together.
- `pnpm emulators` starts the Auth and Firestore emulators on this computer, with the rules of this repository ([`firebase.json`](../firebase.json): Auth on port 9099, Firestore on 8080). `pnpm dev:emulators` then starts the app in the `emulators` mode, which reads [`.env.emulators`](../.env.emulators). With `VITE_FIREBASE_EMULATORS=1`, [`firebase.ts`](../src/lib/firebase.ts) uses the project id `demo-drimo` and connects to the emulators. Sign-in, families, invitations and sync then work without a Firebase project. The rules apply there too: the first account to set up a baby owns the family, and a second one joins by invitation. Any made-up address works on the emulator's sign-in page.

## Reminders

Push reminders are planned on the phones and sent by the Worker. The Worker has no app logic and no text of its own except the test notification.

**Planning, on a phone.** [`reminders.ts`](../src/lib/reminders.ts) works out the upcoming reminders from the same guidance the Home screen shows. The kinds are `wake`, `feed`, `timer` (a timer that looks forgotten), `soon` (the baby's usual time to fall asleep, opt-in) and `daily` (a daily item not yet ticked off). Each reminder has a stable `key`, a due time `at`, and its title and body in every language of the app (`texts`), formatted in the phone's local time.

**Publishing.** [`push.svelte.ts`](../src/lib/push.svelte.ts) calls the planner from an effect in [`+layout.svelte`](../src/routes/+layout.svelte) whenever the data behind it changes, and also when the day turns. It writes `items` and `basis` to `push/{wid}` only when the plan differs from what this phone last wrote. `basis` is the newest `updatedAt` among the entries, and the rules refuse an older one, so a phone that has not synced yet cannot overwrite a fresher plan. Only parents and carers publish.

**Per phone.** Each phone that turns reminders on has an entry in `push/{wid}.devices`, under a random id kept in `drimo-push`. It holds the account id, the push subscription (`sub`, or `null` when off), the phone's own lead times per kind (`leads`, minutes before `at`, or `null` for off), the phone's language (`lang`) and the time of the last "Send a test" (`test`).

**Sending, in the Worker.** The cron runs every minute (`triggers.crons` in [`wrangler.jsonc`](../wrangler.jsonc)). [`index.ts`](../src/worker/index.ts) lists all `push` documents through a small REST client ([`firestore.ts`](../src/worker/firestore.ts)). For each phone, [`due.ts`](../src/worker/due.ts) picks the reminders whose time minus that phone's lead has come, that were not sent yet, and that are not more than 20 minutes late. The text is in the phone's language. [`webpush.ts`](../src/worker/webpush.ts) encrypts and sends them with WebCrypto only (VAPID and `aes128gcm`). The Worker then writes back only the fields that changed: `sent` per phone, `sub: null` for a subscription the push service no longer knows (404 or 410), and the heartbeat. On the phone, the service worker shows the notification; one notification per kind replaces the older one, and each daily item has its own.

**The heartbeat.** `push/{wid}.cron` is `{ at, error }`. The Worker refreshes it every 10 minutes, or sooner when the error changes. A phone with reminders on watches it, and Home warns when it is more than 25 minutes old or carries an error, because then reminders cannot be relied on.

**Keys and settings.**

| Name                       | Kind                        | What                                                                             |
| -------------------------- | --------------------------- | -------------------------------------------------------------------------------- |
| `VITE_VAPID_PUBLIC_KEY`    | Build variable              | Public half of the VAPID key pair, in `.env`. Without it there are no reminders. |
| `VAPID_PRIVATE_KEY`        | Cloudflare secret           | Private half, as a JWK. `pnpm vapid` prints both halves.                         |
| `FIREBASE_SERVICE_ACCOUNT` | Cloudflare secret           | The Firebase service account key file (JSON), so the cron can read and write.    |
| `VAPID_SUBJECT`            | Variable (`wrangler.jsonc`) | The app's address or a `mailto:` link, for the push services.                    |

Without the two secrets the cron logs a warning and does nothing.

## Guidance

The age-based numbers live in [`src/lib/guidance`](../src/lib/guidance):

| File                                                     | What                                                                                                                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`tables.ts`](../src/lib/guidance/tables.ts)             | Reference numbers by age band: feed intervals, sleep cycles, wake windows, diaper and tummy time targets. Each table names its source in a comment. |
| [`stages.ts`](../src/lib/guidance/stages.ts)             | The stages from birth to 2 years, and when the first one ends.                                                                                      |
| [`suggest.ts`](../src/lib/guidance/suggest.ts)           | The next feed and wake suggestions on the live card.                                                                                                |
| [`alerts.ts`](../src/lib/guidance/alerts.ts)             | The gentle notes on Home (fever, stool colour, few wet diapers), with sources.                                                                      |
| [`cycle.ts`](../src/lib/guidance/cycle.ts)               | Learns the baby's own sleep-cycle length from sleeps the baby woke from alone.                                                                      |
| [`usual.ts`](../src/lib/guidance/usual.ts)               | What this baby usually does, from the baby's own last two weeks. No age table.                                                                      |
| [`feedSessions.ts`](../src/lib/guidance/feedSessions.ts) | Groups a feed and its top-ups into one session.                                                                                                     |
| [`who.ts`](../src/lib/guidance/who.ts)                   | WHO Child Growth Standards for the growth percentiles, with the download sources.                                                                   |

The research behind the numbers is in [`docs/research`](research), with a source for each figure and how sure it is.

**The product rule:** guidance is information, never a judgement. A number that depends on age carries its source and a note to ask the pediatrician. The app gives no dose advice and no diagnosis: medicine doses are the parents' own free text, and alerts describe what was logged and when to call the pediatrician. A parent's own limits never change by themselves; a new stage is announced and the parents decide.

## Text and languages

No component contains user-facing text. [`i18n.ts`](../src/lib/i18n.ts) exports `t`, the dictionary of the current language, and screens read strings such as `t.common.save`. English in [`src/lib/i18n/en`](../src/lib/i18n/en) defines the shape: one file per area of the app, gathered in `index.ts`. Each Slovak file in [`src/lib/i18n/sk`](../src/lib/i18n/sk) ends with `satisfies Shape<typeof en>` ([`shape.ts`](../src/lib/i18n/shape.ts)), so a missing key, an extra key or a function with different arguments is a type error. The language is fixed when the page loads: changing it saves `drimo-lang` and reloads. Read `t` when the text is needed, not at the top of a module, or the string stays in the language of that moment. Dates and numbers go through `dateFormatter` and `numberFormatter` in the same file. `pnpm i18n:check` fails when Slovak letters appear outside the Slovak dictionary. How to translate and how to add a language is in [Translating Drimo](translating.md).

### What arrives from the server is checked

The rules cannot describe every entry in full, so the phone does not trust what it receives either. `mergeEvents` leaves out anything that is not an entry (`isEntry` in [`merge.ts`](../src/lib/merge.ts): a wrong shape, or an entry type from a newer version of the app), instead of failing on it. A phone on an older version therefore simply does not show a type it does not know. The sync watermark is never taken from the future, and the Worker sends only to `https` addresses, to at most 16 phones per family, with a timeout.

## Backup file

[`backup.ts`](../src/lib/backup.ts) makes and reads one JSON file with everything a family has. The Data page in Settings uses it ([`settings/data`](../src/routes/settings/data/+page.svelte)).

- **Format.** `format: "drimo-backup"`, `version: 1`, `exportedAt`, the profile (`baby`), the members' ids and names, and every finished entry that is not deleted, oldest first (a timer that is running is left out: it would run on for weeks after a restore). A file with a newer `version` is refused. Raise `BACKUP_VERSION` only for a change an older app cannot read.
- **Reading.** The file is untrusted input, because it ends up in the family's data. `readBackup` checks the profile and every entry field by field, keeps only known fields, and leaves out what it cannot read (counted, and shown to the parent).
- **Restoring.** `planRestore` works out what to write. It only adds entries the family does not have, and brings back entries that were deleted here. An entry that exists and is not deleted is never touched, so a restore cannot undo newer changes, and running it twice changes nothing the second time. Who logged an entry is kept when that person is a member here (by id, else by name); other entries are saved under the person restoring. In a family the current entries are read from the server first, and the writes go in batches that wait for the server, so a restore needs a connection.

## Testing and checks

The first five must pass before a change is merged (see [CONTRIBUTING](../CONTRIBUTING.md)). Run the sixth when you change the rules.

| Command           | What it checks                                                          |
| ----------------- | ----------------------------------------------------------------------- |
| `pnpm check`      | Types, with `svelte-check`.                                             |
| `pnpm test`       | Unit tests with Vitest: every `src/**/*.test.ts`.                       |
| `pnpm lint`       | Prettier and ESLint (`pnpm format` fixes the formatting).               |
| `pnpm i18n:check` | No Slovak text outside the Slovak dictionary.                           |
| `pnpm build`      | The static build into `build/`.                                         |
| `pnpm test:rules` | The Firestore rules, in the emulator. Run it when you change the rules. |

About the unit tests ([`vite.config.ts`](../vite.config.ts)):

- They run in Slovak ([`src/test-setup.ts`](../src/test-setup.ts)), whatever the machine's language. A file named `*.en.test.ts` switches to English with `setLang('en', 'en-US')`. New logic that builds text should have a test in both.
- They run in the `Europe/Bratislava` time zone, so the days when the clock changes (23 and 25 hours) are tested.
- Most logic is in plain modules in `src/lib` with a test file next to each. The Worker's logic is tested the same way (`due.test.ts`, `webpush.test.ts`).

To look at a change, use the demo: `pnpm dev`, open the app at 360×780 and choose the demo data. It needs no account.

## How an installed app updates

The app is installed from the browser, so a new version arrives as a new service worker ([`src/service-worker/index.ts`](../src/service-worker/index.ts)). It downloads every file of the new build into its own cache and then waits: the old worker keeps serving the old files, so a running app never mixes old and new code.

[`UpdatePill.svelte`](../src/lib/components/UpdatePill.svelte) decides when the waiting version takes over, which reloads the page:

- by itself right after the app opens, before anyone has touched it;
- by itself when the app goes to the background;
- on a tap on the "New version · update" pill, which shows while the app is in use.

It never happens during sign-in or setup, under an open sheet, while an Undo is on offer or while a file is being chosen, where a reload would cost something ([`update.ts`](../src/lib/update.ts), with tests). The app also asks the browser to look for a new version every time it comes back to the foreground.

## The demo, and serving from a folder

A build without the `VITE_FIREBASE_…` values has no sign-in: the first screen says so and offers the demo, which keeps everything in the browser's storage ([`Login.svelte`](../src/lib/components/Login.svelte), `configured` in [`firebase.ts`](../src/lib/firebase.ts)). That build is the public demo. `VITE_SOURCE_URL` adds a link from that screen to the source.

`BASE_PATH=/some-folder pnpm build` makes a build that runs from a folder instead of the root of a site, as GitHub Pages serves a project. For that to keep working:

- compare `page.route.id`, not the address, to know which screen is shown;
- build links with `resolve()` from `$app/paths`;
- in the service worker and the manifests, use addresses relative to the file itself.
