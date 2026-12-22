# Contributing to Drimo

Thanks for looking. Drimo is a small project kept by one parent in spare time, so the most useful contributions are small and focused: a bug with the steps to see it, a fix with a test, a translation.

## Before you start

- **Never post real family data.** No screenshots, exports or logs with a real child's name, birth date, photo or entries. The demo data (sign-in screen → demo) shows every screen and is safe to share.
- **A bug or a small fix:** open an issue or a pull request directly.
- **A new feature:** open an issue first. The app is deliberately minimal and many ideas will be declined to keep it that way.
- **A security problem:** do not open an issue. See [SECURITY.md](SECURITY.md).

## Run it

You need Node 22.17 or newer and pnpm (the repository uses pnpm only).

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173 at phone width (360×780) and choose the demo data. The demo needs no account and no Firebase project.

To work on sign-in, families, invitations or sync, run the app against the Firebase emulators (needs Java 25 or newer):

```sh
pnpm emulators        # the Auth and Firestore emulators, with this repository's rules
pnpm dev:emulators    # in a second terminal: the app, pointed at them
```

Sign in on the emulator's own page with any made-up address. The first account to set up a baby owns the family; a second one joins through an invitation link, as on a real project.

[How Drimo is built](docs/architecture.md) is a tour of the code.

## The checks

All five must pass before a pull request is merged:

```sh
pnpm check        # types
pnpm test         # unit tests
pnpm lint         # prettier and eslint (pnpm format fixes the formatting)
pnpm i18n:check   # no Slovak text outside the Slovak dictionary
pnpm build        # the static build
```

A change to `firestore.rules` also needs `pnpm test:rules`, which runs the rules' tests (`tests/rules`) in the Firestore emulator. A new rule comes with a test for what it allows and one for what it refuses.

## What a change should respect

- **Thumb-first and minimal.** Actions sit in the bottom half of the screen. Logging an entry takes one or two taps. New features are opt-in and off by default.
- **Check the screen you changed** at 360×780, in the light and the dark theme, in English and in Slovak.
- **No user-facing text in components.** Every string lives in the dictionaries under `src/lib/i18n/`, in every language. English is the source of the key shape, and the other languages must have the same keys (a missing key is a type error).
- **Guidance is information, never a judgement.** A number that depends on age carries its source (see `docs/research`) and a note to ask the pediatrician. No dose advice and no diagnosis.
- **Old phones keep working.** A change to the data model must not break a phone that still runs an older version: new fields are optional and default to the old behaviour.
- **Nothing private in the repository.** No real names, e-mail addresses, Firebase project IDs, keys or deployment addresses in code, tests, screenshots or commit messages. Demo and test data use made-up names and `example.com`.

## Tests

Tests run with Vitest. Most of the app's logic is in plain TypeScript modules in `src/lib`, next to their tests.

The test suite runs in Slovak by default (`src/test-setup.ts`), because the app was first written in Slovak and Slovak grammar is the harder case. A file named `*.en.test.ts` switches to English with `setLang('en', 'en-US')`. New logic that builds text should have a test in both.

## Translations

The languages are in `src/lib/i18n/<language>/`, one file per area of the app. To improve a wording, edit the string in that language's file. Keep the terms consistent with the rest of that language, and keep medical wording as careful as the original.

[Translating](docs/translating.md) has the rules for the text and the steps for adding a language. Open an issue before you start a new language, so the work is not done twice.

## Commits and pull requests

- One topic per pull request.
- Commit messages in plain English that say what changed for the person using the app, or why the code changed.
- Say in the pull request how you checked the change, and add a screenshot from the demo data if a screen changed.

## Licence

Drimo is licensed under the AGPL-3.0-or-later. By contributing you agree that your contribution is released under the same licence.
