# Drimo

A self-hosted, phone-first web app for tracking a baby's first year. SvelteKit and Svelte 5 as a static single-page app, Tailwind, Firebase (Google sign-in, Firestore with an offline cache) and a Cloudflare Worker for hosting and the reminder cron. `README.md` has the setup.

## Commands

- `pnpm dev`, `pnpm check`, `pnpm test`, `pnpm lint`, `pnpm build`. All four checks must pass before a commit.
- Package manager is pnpm only: `pnpm exec <bin>` for a local binary, `pnpm dlx <pkg>` for a remote one.
- The demo (sign-in screen → demo data) runs without any config and is the way to look at a change.

## Rules

- **This repository is public.** Never write a real person's name, e-mail address, Firebase project ID, API key or deployment address into any file, test, screenshot or commit message. Demo and test data use made-up names and `example.com`.
- **Secrets stay out of git.** Public config comes from `.env` (see `.env.example`); the two private keys are Cloudflare secrets.
- **No user-facing text in components.** Every string lives in the dictionaries under `src/lib/i18n/`, in every language.
- **Thumb-first and minimal.** Actions sit in the bottom half of the screen, a log entry takes one or two taps, and new features are opt-in. Check a changed screen at 360×780, light and dark.
- **Guidance is information, never a judgement.** Age-based numbers carry a source (`docs/research`) and a "ask your pediatrician" note. No dose advice, no diagnosis.
- **Data model changes must not break a phone on an older version**: new fields are optional and default to the old behaviour.
- Commit or push only when the maintainer asks.

A local, untracked `PLAN.md` may hold the maintainer's working plan. If it exists, read it before starting work.
