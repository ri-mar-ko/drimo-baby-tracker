# Drimo

Baby tracker for sleep, feeds and diapers: one or two parents, one shared log, hosted by you.

<p align="center">
  <img src="docs/images/social-preview.png" width="860" alt="Drimo: Home in the light and the dark theme with a running sleep timer, and the growth chart" />
</p>

When did she last eat? How long has he been asleep? Who changed the last diaper? Drimo answers at a glance, on both parents' phones, even at 3 a.m. and even without a signal.

It is a free, open-source web app for the first year with a baby. There is no company behind it and no Drimo account: you put your own copy online, and your family's records stay in your own Firebase project. No ads, no tracking, no subscription.

**[Why Drimo](#why-drimo-and-not-an-app-from-the-store)** · **[What it does](#what-it-does)** · **[Try the demo](https://ri-mar-ko.github.io/drimo-baby-tracker/)** · **[Host it for your family](#host-it-for-your-family)** · **[User guide](docs/using-drimo.md)**

## Why Drimo and not an app from the store?

There are good baby trackers on Google Play, and most of them log the same things. These are the reasons to pick this one:

- **It tells you when to wake the baby, and why.** When a feed is coming up, Drimo looks for the end of a sleep cycle before it, when sleep is lighter. It starts from the usual cycle for the age, and moves towards your baby's own after a few natural wake-ups. You see the cycles and the time window, not only a time.
- **Everything is included.** Some store apps show ads or keep their sleep suggestions for subscribers. Drimo has no ads, no paid tier and nothing to unlock.
- **Your records are in your own project.** They are not in an app company's database next to other families'. Google stores them for you, and [Ways to run Drimo](docs/ways-to-run.md) says exactly who can see what.
- **You don't depend on an app company.** Nobody can close your copy, sell it or start charging for it. It does run on the free plans of Google and Cloudflare; a backup file holds your entries if you ever want to move.
- **It shows numbers without judging you.** Days are compared with your baby's own past days, and age-based guidance names its sources.
- **You can change it.** Hide the cards you don't use, or change the code itself.

|                        | Drimo                        | A typical store app                |
| ---------------------- | ---------------------------- | ---------------------------------- |
| Price                  | Free, everything included    | Often free with ads or a paid tier |
| Where the records are  | Your own Firebase project    | Usually the app company's servers  |
| Source code            | Open, yours to change        | Usually closed                     |
| Getting started        | About an hour of setup, once | **Install and go**                 |
| iPhone, several babies | iPhone untested, one baby    | **Often both**                     |
| Help when it's stuck   | The guides and GitHub issues | **Often a support team**           |

If you want something that works in two minutes, take a store app. If an hour of setup is worth having your own, read on.

## What it does

**Log with one thumb**

- Start and stop sleep and breastfeeding timers, and log a diaper with one tap.
- Home shows what is running now and when each thing last happened.
- Tummy time, growth and a few health records have their place too.

**Share the work**

- One parent starts a timer, the other stops it. Both phones update live.
- Grandparents or a babysitter can join as a caregiver, who logs, or as a viewer, who only looks. People get in only with an invitation from a parent.
- Optional push reminders reach each phone in its own language.

**Know what comes next**

- A suggested time to wake the baby before the next feed is due, at the end of a sleep cycle.
- A limit between feeds, counted from the start of a feed, with separate day and night gaps. You can switch it off.

**Look back**

- Day, week and month views of sleep, feeding and diapers, compared with the baby's own past days.
- Growth on the WHO percentile curves.
- A printable summary for the pediatrician, or a read-only link that expires by itself.

**Keep your data**

- It works offline and syncs when the phone is back online.
- Save everything to a backup file or export it as CSV. A restore never overwrites an entry.

The interface is in English and Slovak, in a light and a dark theme.

<p align="center">
  <img src="docs/images/home-light.png" width="200" alt="Home in the light theme: the day at a glance, a running sleep timer and the suggested time to wake" />
  <img src="docs/images/home-dark.png" width="200" alt="The same screen in the dark theme" />
  <img src="docs/images/sleep-week.png" width="200" alt="A week of sleep: the average a day, night and day sleep per day" />
  <img src="docs/images/growth.png" width="200" alt="Growth: weight on the WHO percentile curves" />
</p>
<p align="center">
  <img src="docs/images/journal.png" width="200" alt="The Journal: every entry of the day, with who logged it" />
  <img src="docs/images/feeding-day.png" width="200" alt="Feeding, one day: the feeds on a timeline and when the next one is due" />
  <img src="docs/images/report.png" width="200" alt="The report for the doctor: averages for the last 7 days" />
  <img src="docs/images/family.png" width="200" alt="Family and sharing: members with their roles, invitations and report links" />
</p>

**[Using Drimo](docs/using-drimo.md)** explains each screen and what to tap.

> [!NOTE]
> Drimo is not a medical device and does not diagnose, treat, cure or prevent any medical condition. The age guidance is general information with sources in [`docs/research`](docs/research). When in doubt, ask your pediatrician.

## Try it

**[Open the demo in your browser](https://ri-mar-ko.github.io/drimo-baby-tracker/)**, best on a phone, and choose **Try it with demo data**. It needs no account, and everything you tap stays in that browser. It is only for looking around, so don't keep real records in it.

To run it on your own computer, you need [Node.js](https://nodejs.org) 22.17 or newer and [pnpm](https://pnpm.io/installation). In a copy of this repository, run:

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173 at phone width and choose **Try it with demo data**. The screenshots above are from the demo.

## Host it for your family

You don't have to write code, but you will copy a few commands into a terminal. If you'd rather not, a coding agent can [do the setup with you](docs/setup-with-an-agent.md).

It fits in the free plans of Firebase and Cloudflare. You need a Cloudflare account, a Google account for each person, and about an hour.

1. Create a Firebase project: Google sign-in and a Firestore database.
2. Publish the security rules, [`firestore.rules`](firestore.rules), as they are. There is nothing in them to edit.
3. Copy `.env.example` to `.env` and fill in the Firebase web config.
4. Deploy to Cloudflare, from your computer or from a fork, and allow the app's address in Firebase.
5. Open the address on your phone, sign in and set up the baby: the first person to do that owns this copy. Everyone else joins with an invitation link from the app, which works once.
6. Optional: push reminders, with two keys kept as Cloudflare secrets.

**[The self-hosting guide](docs/self-hosting.md)** has every step, what you should see after it, and what to do when you don't. Two more pages:

- [Ways to run Drimo](docs/ways-to-run.md) compares the options and says which company can see what.
- [Set up Drimo with your coding agent](docs/setup-with-an-agent.md) is the same setup as a runbook an AI coding agent can follow.

Nothing personal has to go into any file of the repository. A fork is public all the same: never commit your `.env` or a key to it.

## Make it yours

The copy you host is your own, so change whatever you like: the colours, the wording, the cards on Home, the name and the icon. Do it yourself, or ask a coding agent to do it for you; [`CLAUDE.md`](CLAUDE.md) tells an agent the project's rules and commands, and the demo shows the result without touching your data.

[Make it yours](docs/customizing.md) says where each thing lives and how to keep your changes when a new version comes out. If a change would suit other families too, a pull request is welcome.

## Known limits

- **Android first.** It is built for Chrome and Samsung Internet on Android. iOS is untested.
- **One baby per family.**
- **Up to 2 parents and 6 others** in a family.
- **Metric units and a 24-hour clock.**
- **Your data sits with Google,** in your own project. It is not end-to-end encrypted; [Ways to run Drimo](docs/ways-to-run.md) says who can see what.

## Develop

```sh
pnpm check        # types
pnpm lint         # prettier + eslint
pnpm test         # unit tests (vitest)
pnpm i18n:check   # no text outside the dictionaries
pnpm build        # static build into ./build
pnpm test:rules   # the Firestore rules, in the emulator (needs Java 25+)
```

`pnpm emulators` with `pnpm dev:emulators` runs the whole app against the Firebase emulators, sign-in and invitations included, with no project and no real data.

SvelteKit and Svelte 5 as a static single-page app, Tailwind, Firebase (Google sign-in, Firestore with an offline cache), a service worker for the offline shell, and a Cloudflare Worker for hosting and the reminder cron.

- [How Drimo is built](docs/architecture.md): the data model, sync, the rules, reminders.
- [Translating](docs/translating.md): fixing a wording or adding a language.
- [Contributing](CONTRIBUTING.md) and the [security policy](SECURITY.md).
- [Changelog](CHANGELOG.md).

## Say thanks

Drimo is free and will stay free. If it helped you and you'd like to say thanks, a star on this repository or a short note is plenty. Nothing is expected.

## Licence

[AGPL-3.0](LICENSE). You can use, change and host it freely. If you offer a changed version to other people, you share your changes under the same licence.
