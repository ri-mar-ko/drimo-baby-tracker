# Make it yours

You host your own copy of Drimo, so it is yours to change. If you would like other colours, another name, different wording, or a button the app does not have, you can change it.

You can do it in two ways: edit the files yourself, or ask a coding agent (Claude Code, or any other tool that works in a terminal) to do it for you. You do not need to be a developer for small changes. This page says where things live, so that you or your agent can find them quickly.

## First look in the app's settings

A lot can be changed without touching any code:

- **Home:** **Edit Home** at the bottom of Home moves cards, hides them and brings them back. Only on this phone.
- **Day, week and month views:** **Arrange cards** does the same for the detail pages.
- **Profile → Appearance and entries:** light, dark or automatic theme (with your own dark hours), the language, and which entry types are offered under the + button.
- **Daily items** (vitamin D, drops, anything the baby gets every day): on the Daily card on Home, each with an optional reminder time.
- **Profile → Feeding and waking** and **Profile → Notifications:** the feed limit and which reminders each phone gets.

If what you want is not there, read on.

## Colours and the look

All colours are CSS variables in `src/app.css`:

- the block `:root, [data-theme='light']` holds the light theme,
- the block `[data-theme='dark']` holds the dark (night) theme,
- `@theme inline` turns most of them into Tailwind colour names, so `--sleep-soft` becomes `bg-sleep-soft` in the components. The rest are used directly as `var(--mom)` and so on.

The variables: `--bg`, `--card`, `--card-2`, `--ink` (text), `--muted`, `--line`, `--accent` and `--accent-ink`; one colour per entry type with a soft version for card backgrounds (`--sleep`, `--feed`, `--diaper`, `--tummy`); `--mom` and `--dad` (who logged an entry); `--fab` (the + button); the chart colours (`--c-wet`, `--c-dirty`, `--c-night`, `--c-day`, `--c-feed`); and `--up` and `--down` for comparisons.

The font is Figtree, imported at the top of `src/app.css` and named in `--font-sans`. Another font from Fontsource is a `pnpm add` and a change of those two lines.

**Example: a lilac sleep colour.** Change the two sleep variables in both blocks:

```css
/* in :root, [data-theme='light'] */
--sleep: #a78bdb;
--sleep-soft: #efe8fb;

/* in [data-theme='dark'] */
--sleep: #8e78c2;
--sleep-soft: #2c2540;
```

The sleep charts use `--c-night` and `--c-day`, so change those too if the charts should match. Keep the dark theme dim: it is meant for night feeds.

If you change `--bg`, also change the matching colours in `src/routes/+layout.svelte` (the `theme-color` line) and `background_color` and `theme_color` in `static/manifest.webmanifest` and `static/manifest.sk.webmanifest`.

Always look at the result at 360×780, in the light and the dark theme: text on the soft colours must stay easy to read.

## The name and the icon

"Drimo" appears in:

- the dictionaries: `pages.layout.title` (the browser title) and `settings.data.backup.notBackup`, in `src/lib/i18n/en/` and `src/lib/i18n/sk/`,
- `name` and `short_name` in `static/manifest.webmanifest` and `static/manifest.sk.webmanifest` (`short_name` is the name under the home-screen icon),
- the fallback notification title in `src/service-worker/index.ts`,
- `name` in `wrangler.jsonc`, which becomes part of your `*.workers.dev` address. Changing it after the first deploy gives you a new address: add it to Firebase's authorized domains and open the new address on each phone.

Leave the internal `drimo-…` names alone, such as the phone storage keys (`drimo-lang`, `drimo-theme` …) and `BACKUP_FORMAT` in `src/lib/backup.ts`. Renaming them makes phones forget their settings and makes older backup files unreadable.

The icons are in `static/icons`: `icon.svg` (browser tab), `icon-192.png`, `icon-512.png`, `maskable-512.png` (Android crops it to a circle or a rounded square, so keep the drawing well inside the middle) and `apple-touch-icon.png`. Keep the file names and sizes; `src/app.html` and the manifests point at them. An installed app can take a while to show a new icon.

## Texts and wording

Every word the app shows is in `src/lib/i18n/<language>/`, one file per area. Change a text in every language, so both stay the same in meaning. [Translating Drimo](translating.md) explains how the files work and how to add a language.

## Home cards and entry types

- The Home cards are defined in `src/lib/homeWidgets.ts` (which exist, their default order, which are hidden at first), and each card is a component in `src/lib/components/home/widgets/`. `src/lib/components/home/HomeWidgets.svelte` puts them together.
- The entry types are in `src/lib/types.ts`: `EventDataMap` says what each type stores, and `DEFAULT_TYPES` which ones a new family starts with.

Check the settings above first: hiding a card or switching off an entry type needs no code.

A new entry type touches more places: `EventDataMap`, the names in `types.ts` of every language, the + sheet (`src/lib/components/AddSheet.svelte`), the Journal and the CSV export. Ask your agent to find them all with the type checker, and to test it in the demo. Update every phone in the family before anyone logs the new type: a phone on an older version does not know it.

## Guidance numbers

The age guidance, alerts and feed limits are in `src/lib/guidance/`, and their sources are in [`docs/research`](research). You can change them in your copy, but that is your own decision, made with your pediatrician. Drimo is not a medical device, and a changed number is no longer the one its source gives.

## Demo data

The demo family (sign-in screen → **Try it with demo data**) is built in `src/lib/mock.ts`. The names it uses are in `src/lib/i18n/<language>/demo.ts`. Keep them made up.

## Doing it with a coding agent

`CLAUDE.md` at the root of the repository tells a coding agent the project's rules and commands, so it knows to keep text in the dictionaries, to check a screen at phone size and to run the checks. Open the agent in your copy of the repository and ask in your own words. For example:

- "Change the sleep colour to a soft green in both themes and show me Home in light and dark."
- "Add a quick button for a bath to Home."
- "Rename the app to Nestling everywhere the user sees the name, in both languages."
- "Replace the app icon with the picture in `~/Pictures/icon.png`, in every size the app needs."
- "Use a bigger font on the Home cards."
- "Make the dark theme even darker for night feeds."

Then ask the agent to:

1. run the four checks: `pnpm check`, `pnpm test`, `pnpm lint` and `pnpm build`;
2. show you the change in the demo: `pnpm dev`, then **Try it with demo data** at 360×780, in light and dark.

To try sign-in, the family and invitations without touching your real data, run `pnpm emulators` in one terminal and `pnpm dev:emulators` in another. The app then talks to the Firebase emulators on your computer instead of your Firebase project. The emulators need Java 25 or newer.

Deploy only after you have seen the change working.

## Keeping your changes and still getting updates

- Work on a branch of your own copy, or keep your changes small and few.
- To get updates, fetch from the original repository and merge them into your copy. Conflicts are most likely in the files you changed; a coding agent can help resolve them.
- Run the checks and look at the demo after every update, then deploy as before.
- If you change what the app stores, remember that a phone may still run an older version for a while. New stored fields must be optional, and a missing field must mean the old behaviour.

## Never put private things in a public fork

A fork of a public repository is public. Do not commit your family's names, e-mail addresses, your Firebase config (`.env`) or any key. The [README](../README.md#host-it-for-your-family) and [SECURITY.md](../SECURITY.md) say what stays private and where it goes instead; [Set up Drimo with your coding agent](setup-with-an-agent.md#keep-the-familys-details-out-of-git) shows a way to keep the family's details out of git.

## Licence

As the [README](../README.md#licence) says: [AGPL-3.0](../LICENSE). You can use, change and host it freely. If you offer a changed version to other people, you share your changes under the same licence.

## Share it back

If your change would help other families too, a pull request is welcome. [CONTRIBUTING.md](../CONTRIBUTING.md) explains how.
