# Changelog

What changed for a family that hosts Drimo, newest first. Versions follow [semantic versioning](https://semver.org): a new first number means a step you have to take when updating, such as publishing new rules.

When an update changes `firestore.rules`, it says so here: publish the rules again.

## 1.0.0 (2026-12-22)

The first public version.

### The app

- Sleep, feeds (nursing, bottle, pumping), diapers, tummy time, growth, temperature, medicine, baths, meals, doctor visits and notes, logged in one or two taps.
- Running timers shared between phones, a wake suggestion from the baby's own sleep cycles, and a feed limit counted from the start of a feed.
- Day, week and month views, growth on the WHO percentile curves, and a report for the pediatrician to print or to share as a link that expires.
- A family with three roles: parent, caregiver and viewer. Invitations work once and for 7 days.
- Push reminders, sent by the family's own Cloudflare Worker, in each phone's language.
- English and Slovak. Light and dark, by the clock or by choice.
- A backup file of everything, a restore that only adds what is missing, and a CSV export.
- Works offline; an installed app takes a new version by itself.
- A demo with sample data that needs no account.

### For the person who hosts it

- One rules file, `firestore.rules`, published as it is: the first person to set up a baby owns the installation, and everyone else joins by invitation.
- Tests for the rules (`pnpm test:rules`) and a way to run the whole app against the Firebase emulators (`pnpm emulators`, `pnpm dev:emulators`).
- A build without a Firebase project is a demo; `BASE_PATH` builds it for a folder of a site.
- Guides: [using the app](docs/using-drimo.md), [self-hosting](docs/self-hosting.md), [ways to run](docs/ways-to-run.md), [setup with a coding agent](docs/setup-with-an-agent.md), [make it yours](docs/customizing.md), [how it is built](docs/architecture.md), [translating](docs/translating.md).
