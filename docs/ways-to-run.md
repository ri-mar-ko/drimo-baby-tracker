# Ways to run Drimo

Drimo has no central server. Every family runs its own copy, and the maintainer holds nobody's data. This page explains the ways to do that, what each one costs you, and which company can see what.

Today one way exists: Firebase and Cloudflare (option A). The other options are planned and are marked as such. Nothing on this page asks you to run a step that does not work yet.

If you would rather let an AI coding agent do the setup for you, see [Set up Drimo with your coding agent](setup-with-an-agent.md).

## At a glance

|                                  | Demo                   | A. Firebase and Cloudflare                        | B1. This phone only                  | B2. Your own Cloudflare, no Google |
| -------------------------------- | ---------------------- | ------------------------------------------------- | ------------------------------------ | ---------------------------------- |
| Status                           | Available              | **Available**                                     | Planned                              | Planned                            |
| Who holds the data               | This browser           | Google (Firebase), in your own project            | This phone                           | Cloudflare, in your own account    |
| Accounts you need                | None                   | A Google account per parent, a Cloudflare account | None                                 | A Cloudflare account               |
| Works on two phones              | No                     | Yes, live                                         | No (one-way copy by file is planned) | Yes, live                          |
| Reminders when the app is closed | No                     | Yes                                               | No                                   | Yes                                |
| Report link for a doctor         | Only on the same phone | Yes                                               | No (printed report instead)          | Planned                            |
| Cost                             | Free                   | Free plans are enough for one family              | Free                                 | Free plan expected to be enough    |
| Effort to set up                 | None                   | About half an hour to an hour                     | None                                 | Expected to be similar to A        |

## The demo

**What it is.** The sign-in screen has "Try it with demo data". It fills the app with a made-up family so you can look around. It needs no account and no setup.

**Do not keep real records in it.** The demo stores everything in the browser's local storage on this one phone. There is no backup, nothing syncs to a second phone, and the browser may delete the data if you clear site data or the phone runs low on space. The Data page in the demo also has buttons that replace everything with sample data. Use it to try the app, not to track your baby.

## Option A: Firebase and Cloudflare (available)

**What it is.** The app is served by a Cloudflare Worker in your own Cloudflare account. Your family's entries live in Firestore, a database in your own Firebase project. Each parent signs in with Google. A small scheduled job in the same Worker sends the push reminders.

**Who it suits.** Families who already use Google accounts and want two phones in sync, offline logging, and reminders that arrive when the app is closed.

**What you give up.** Your data sits with Google, and both parents need a Google account.

**Privacy: which company can see what.**

- **Google (Firebase)** stores everything the app saves: every entry, the baby's profile, the family members' first names and Google e-mail addresses, each phone's push settings, and the planned reminder texts. It is stored in your own project, and the security rules let only your family's accounts read it. It is not end-to-end encrypted: Google runs the database and can technically read it. Google also handles the sign-in.
- **Cloudflare** serves the app's files and runs the reminder job. It sees requests to your app's address, such as IP addresses. The reminder job reads the planned reminders and push subscriptions from Firestore while it runs; it does not keep a copy. Logging is switched on in `wrangler.jsonc` (`observability`), so error messages from the job are kept in your Cloudflare account.
- **The phone's push service** carries the reminders to the phone. In Chrome on Android that is Google's push service. The content of a reminder is encrypted for the phone, so the push service sees that a notification was sent and when, not what it says.
- **The maintainer** sees nothing. There is no analytics and no tracking.

**Cost.** For one family, both free plans are enough. Firebase's free plan (Spark) needs no payment method. Its Firestore allowance is 1 GiB stored, 50,000 reads, 20,000 writes and 20,000 deletes a day ([Firebase pricing](https://firebase.google.com/pricing), checked 2026-12-20). Cloudflare's free Workers plan allows 100,000 requests a day, and requests for the app's static files are free ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), checked 2026-12-20). The reminder job runs once a minute, which is 1,440 runs a day. Each run reads the reminder plan once, so it uses about 1,440 of the 50,000 daily Firestore reads. Free plans change; check the current pricing pages before you rely on these numbers.

**Setup outline.** The full steps are in the [self-hosting guide](self-hosting.md). In short:

1. Create a Firebase project. Turn on Google sign-in and create a Firestore database.
2. Publish the security rules as they are. The first person to sign in and set up the baby owns the installation; everyone else joins with an invitation link from a parent.
3. Copy `.env.example` to `.env` and fill in your Firebase web app config.
4. Deploy the Worker to Cloudflare and add its address to Firebase's authorized domains.
5. Optional: create the keys for push reminders and add them as Cloudflare secrets.
6. Open the address on each phone, sign in, and add it to the home screen. One parent creates the family and invites the other.

**Known limits of option A today.**

- An invitation link is the key to the family until it is used (once) or a week has passed. Send it only to the person it is for.
- **A forked repository is public.** Nothing personal has to be in it, but never commit your `.env` or a key ([GitHub docs on forks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-permissions-and-visibility-of-forks), checked 2026-12-20).

### Signing in without a Google account (not available yet)

Firebase can also sign people in with a link sent by e-mail, so a parent would not need a Google account. This is not built. It would be a small change, but it is a narrow option:

- Your data still lives with Google, in Firestore. Only the sign-in changes.
- The person who sets up the Firebase project still needs a Google account.
- Firebase's free plan sends at most 5 sign-in link e-mails a day ([Firebase Authentication limits](https://firebase.google.com/docs/auth/limits), checked 2026-12-20). That is enough for a family that signs in rarely.

It helps a family where one parent does not want a Google account. It does not help a family that does not want Google to hold the data. For that, see option B2.

## Option B1: This phone only (planned)

**Not available yet.** Do not use the demo for this: it is not built to keep real records.

**What is planned.** A mode with no account and no server. You choose "This phone only" on the sign-in screen, set up your baby, and everything stays on the phone.

- The data is kept in the browser's database on the phone, and the app asks the browser to keep it permanently.
- The backup file that exists today (Profile → Data and export), to save anywhere and restore from. It is also the way to move between options.
- A one-way copy to a second phone by backup file. This is a copy, not a sync: entries made on the second phone do not come back.
- The printable report for the pediatrician, instead of a report link.

**Who it suits.** One parent who logs on one phone and wants no account at all and no company holding the data.

**What you give up.**

- **No second parent in sync.** Two phones cannot log into the same family.
- **No reminders when the app is closed.** A reminder needs a server to send it, and this mode has none.
- **No report links.** A link needs a server to hold the copy.
- **You are the backup.** If the phone is lost or the browser data is cleared, everything since your last backup file is gone.

**Privacy.** No company sees your entries. You still download the app from wherever it is hosted, so that host sees that your phone opened it.

**Setup outline (planned).** Open the app, choose "This phone only", add the app to the home screen, and save a backup file now and then. There is nothing to deploy if you use someone's hosted copy of the app; to host the app files yourself, any static host works.

## Option B2: Your own Cloudflare account, no Google (planned)

**Not available yet.** This is the recommended direction for families who want sync between phones without Google. It is a design, not a promise of a date.

**What is planned.** The Cloudflare Worker you already deploy in option A would also hold the data, so the whole app lives in one Cloudflare account and Firebase is not used at all.

- Each family's entries are kept in a small database inside the Worker (a Cloudflare Durable Object with its own SQLite storage). It is in your Cloudflare account.
- Both phones keep a live connection to it, so a timer started on one phone shows on the other, as today.
- Each phone keeps its own copy, so logging works offline and catches up when the connection returns.
- Joining works with an invitation link, as today. Instead of Google sign-in, each phone gets its own key when it joins. Passkeys are being considered.
- Reminders when the app is closed keep working: the same scheduled job reads the plan from the Worker instead of from Firestore.

**Who it suits.** Two parents who want live sync and reminders, and who do not want Google to hold the data or to need Google accounts.

**What you give up.** It is new code, so it will be less tested than option A at first. You trust Cloudflare instead of Google. A phone that loses its key (for example after clearing the browser) needs a new invitation from the other parent.

**Privacy.** Cloudflare stores the family's data in your account, in readable form, as Google does in option A. The maintainer sees nothing. Reminders in Chrome on Android still pass through Google's push service, encrypted, as described under option A. If you want no Google involvement at all, leave reminders off.

**Cost.** Cloudflare's free Workers plan includes SQLite-backed Durable Objects: 100,000 requests, 5 million rows read and 100,000 rows written a day, and 5 GB stored ([Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), checked 2026-12-20). One family should use a small part of that, but this has not been measured yet. Check the current pricing page.

**Setup outline (planned).** Expected to be shorter than option A: create a Cloudflare account, deploy the Worker, open the address on the first phone to create the family, and invite the second phone. No Firebase project, no Google sign-in setup, no authorized domains.

## Options we looked at and did not pick

These were considered for "sync without Google". Each one is a reasonable product; it is the fit for a parent who hosts their own copy on a free plan that is poor.

- **Cloudflare D1** (a database behind the Worker): free plan allows 5 million rows read and 100,000 written a day ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), checked 2026-12-20). It has no live connection to the phones, so the other phone would only see changes by asking again and again. Durable Objects give the same storage plus the live connection.
- **Turso:** a hosted SQLite service with a free plan of 100 databases and 5 GB ([Turso pricing](https://turso.tech/pricing), checked 2026-12-20) and a sync feature where the last push wins ([Turso Sync](https://docs.turso.tech/sync/usage), checked 2026-12-20). Its database tokens are not made for a browser to hold, so it would need a server in front anyway, and it adds a third company.
- **PocketBase:** a single program with a database, sign-in and live updates. It needs a server that you keep running and updated, and its own documentation says it is not yet recommended for critical production use before version 1.0 ([PocketBase docs](https://pocketbase.io/docs/), checked 2026-12-20). A good choice for people who already run a home server; too much for most parents.
- **Supabase:** a hosted database with sign-in and live updates. Free projects are paused after a week of inactivity ([Supabase pricing](https://supabase.com/pricing), checked 2026-12-20), and it has no offline mode of its own.
- **InstantDB:** its hosted service is closed to new sign-ups ([InstantDB pricing](https://www.instantdb.com/pricing), checked 2026-12-20).
- **Convex, Appwrite:** hosted backends, so another company holds the data, with no offline logging of the kind the app needs.
- **Local-first sync libraries** (Automerge, Yjs, Jazz, Evolu, Triplit, ElectricSQL, PowerSync): they solve sync well, but each still needs a server or a relay, and adopting one means rewriting how the app stores data. They may be worth another look later; Evolu, with end-to-end encryption and a relay you can host yourself, is the closest fit.
- **CouchDB with PouchDB:** proven offline sync, but you run CouchDB on a server yourself.
- **File sync** (Nextcloud, WebDAV, a cloud drive): two phones writing to one file at the same time lose entries, and there is no way to send reminders.

## Moving between options

Profile → Data and export saves a backup: one file with every finished entry and the baby's profile. "Restore from a backup" on the same page reads such a file into the family you are signed in to, or into the demo. It adds the entries that are missing and never changes one that is there. That is how a family's history moves from one setup to another, for example from the demo to option A, or to a new Firebase project. The [self-hosting guide](self-hosting.md#backups) has the steps. The CSV export on the same page is for a spreadsheet and cannot be read back in.

## How to choose

- **You just want to look:** use the demo. Do not keep real records in it.
- **Two parents, reminders, and Google is fine:** option A. It is the only option that exists today.
- **One parent, one phone, no accounts at all:** wait for option B1, or use option A for now.
- **Two parents and no Google:** wait for option B2. Until then, option A is the only way to sync two phones.
- **You already run a home server and want everything there:** none of the planned options targets this yet. Option B2 runs on Cloudflare, not on your own machine.

## Sources

All checked on 2026-12-20. Free plans change; check the current page before relying on a number.

- Firebase pricing: https://firebase.google.com/pricing
- Firebase Authentication limits: https://firebase.google.com/docs/auth/limits
- Firebase e-mail link sign-in: https://firebase.google.com/docs/auth/web/email-link-auth
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Durable Objects pricing: https://developers.cloudflare.com/durable-objects/platform/pricing/
- Durable Objects and live connections (WebSocket hibernation): https://developers.cloudflare.com/durable-objects/best-practices/websockets/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Turso pricing: https://turso.tech/pricing
- Turso Sync: https://docs.turso.tech/sync/usage
- PocketBase: https://pocketbase.io/docs/
- Supabase pricing: https://supabase.com/pricing
- InstantDB pricing: https://www.instantdb.com/pricing
- Convex pricing: https://www.convex.dev/pricing
- GitHub, visibility of forks: https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-permissions-and-visibility-of-forks
