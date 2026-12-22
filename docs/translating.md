# Translating Drimo

Drimo's interface is in English and Slovak. This page explains how the text is organised, how to fix one wording, and how to add a whole language. The walkthrough uses German (`de`) as the example; replace it with your language.

If you plan to add a language for everyone, open an issue first so the work is not done twice (see [CONTRIBUTING.md](../CONTRIBUTING.md)). If you only want it in your own copy, go ahead.

## How the text is organised

- Every user-facing string lives in `src/lib/i18n/<lang>/`, one file per area of the app (`common.ts`, `home.ts`, `sleep.ts`, `alerts.ts` …). Components never contain text of their own.
- `src/lib/i18n/<lang>/index.ts` puts the files together into one dictionary and exports the language's own name (`English`, `Slovenčina`).
- **English is the source of the shape.** Every other language has the same files and the same keys. Each Slovak file ends with `satisfies Shape<typeof en>` (the type is in `src/lib/i18n/shape.ts`), so a missing key, an extra key, or a function with different arguments is a type error that `pnpm check` reports.
- The runtime is `src/lib/i18n.ts`. Components read `t` (`t.common.save`). The language is chosen once when the app loads: the one saved on this phone, otherwise Slovak on a Slovak phone and English everywhere else. Changing it under **Profile → Appearance and entries → Language** saves it on this phone only (`chooseLang`) and reloads the app. `currentLang()` returns it; tests and the Worker switch with `setLang()`.
- Because the language is fixed per page load, read `t` when the text is needed, not at the top of a module. Text that depends on something at runtime is a getter or a function (see below).

## Fix one wording

1. Find the text: `grep -rn "Gas drops" src/lib/i18n/` shows the file and the key.
2. Change the string in that file. Keep the terms the rest of that language uses.
3. If you changed the meaning, not only the wording, change the same key in every other language too.
4. Look at it in the demo (see [Look at the result](#look-at-the-result)) and run the checks at the end of this page.

## Add a language, step by step

### 1. Copy the English dictionary

```sh
cp -r src/lib/i18n/en src/lib/i18n/de
```

Translate from the English files: they are the source, and their comments explain where each string appears. Then make every file check itself against English, the way the Slovak files do. At the top of `src/lib/i18n/de/format.ts`, for example:

```ts
import type { format as en } from '../en/format';
import type { Shape } from '../shape';

export const format = {
	today: 'heute'
	// …
} satisfies Shape<typeof en>;
```

In `src/lib/i18n/de/index.ts`, follow `src/lib/i18n/sk/index.ts`: import `type { en }` and `Shape`, set `export const name = 'Deutsch';`, and export `export const de: Shape<typeof en> = { … }` with the same namespaces.

Change the demo names in `src/lib/i18n/de/demo.ts` to made-up names that fit your language. They fill the demo family; never use real people.

### 2. Plural and gender helpers

`src/lib/i18n/grammar.ts` has:

- `pluralEn(n, one, other)`: two forms, for English.
- `pluralSk(n, one, few, other)`: three forms, for Slovak (1; 2–4; 0 and 5 or more).
- `g(m, f)`: the masculine or feminine form for the baby, for languages where words change with the baby's gender. Masculine while the gender is not set. A string that uses `g` must be a getter, so it is read when shown (see `notePlaceholder` in `src/lib/i18n/sk/common.ts`):

  ```ts
  get notePlaceholder() {
  	return `Napr. ${g('nepokojný', 'nepokojná')} po kŕmení`;
  },
  ```

Add a helper for your language next to the others, built on `Intl.PluralRules`, so the plural rules come from the browser and not from your own counting:

```ts
const deRules = new Intl.PluralRules('de');

/** German plural: `pluralDe(n, 'Tag', 'Tage')`. */
export function pluralDe(n: number, one: string, other: string): string {
	return deRules.select(n) === 'one' ? one : other;
}
```

A language with more forms (Polish has `one`, `few`, `many` and `other`) takes one argument per form, like `pluralSk`. Add a test for it in `src/lib/i18n.test.ts`.

### 3. Register the language in `src/lib/i18n.ts`

The type checker points at most of these once `Lang` includes `'de'`. Today some of them name the two languages directly, so do each one by hand:

- Import the dictionary: `import { de, name as deName } from './i18n/de/index';`
- Add it to the type: `export type Lang = 'en' | 'sk' | 'de';`
- Add it to `dictionaries`: `{ en, sk, de }`.
- Add it to `languages`: `{ value: 'de', label: deName }`. This list feeds the language switch and the push reminders.
- `pickLang`: accept `'de'` as a saved choice, and start in German on a German phone (`phone?.toLowerCase().startsWith('de')`). Both checks are written out for `en` and `sk` today.
- `localeFor`: return a locale for German, for example `if (lang === 'de') return 'de-DE';`. Without it, German text would get English (`en-GB`) dates and numbers.

### 4. The app name under the icon

The name under the home-screen icon and the long-press shortcuts come from the web manifest, which cannot follow the language by itself. `src/lib/i18n.ts` points the manifest link at `manifest.<lang>.webmanifest` for every language other than English. Copy `static/manifest.webmanifest` to `static/manifest.de.webmanifest`, set `"lang": "de"`, and translate `name`, `description` and the three `shortcuts` names.

### 5. Push reminders

Each phone plans the reminders and writes every reminder's text in each language of `languages` (`planReminders` in `src/lib/reminders.ts`, stored as `texts.en`, `texts.sk` …). The Worker sends each phone the text in that phone's language, which `src/lib/push.svelte.ts` saves with the phone's push settings. So the reminders need no change of their own, with one exception: the Worker's test notification. In `src/worker/due.ts`, import `reminders as de` from `../lib/i18n/de/reminders` and add `de: de.test` to `testText`.

A phone on an older version writes only the languages it knows. Until every phone in the family has the new version, a German phone may get a reminder in the language of the phone that planned it.

### 6. The text check

`scripts/i18n-check.mjs` looks for Slovak letters outside the Slovak dictionary. German shares some of them (`ä`, and the low opening quote `„`), so add your folder and manifest to `allowed` in that file:

```js
file.startsWith('src/lib/i18n/de/') ||
file === 'static/manifest.de.webmanifest' ||
```

### 7. Tests and docs

- `src/lib/i18n.test.ts` lists the languages exactly and expects a German phone (`de-AT`) to start in English. Update both expectations.
- The test suite runs in Slovak (`src/test-setup.ts`). A test of German text switches for itself, as the `*.en.test.ts` files do for English: `beforeAll(() => setLang('de'))` and `afterAll(() => setLang('sk'))`.
- Update the sentence "The interface is in English and Slovak." in [README.md](../README.md) and at the top of this page.

## Rules for the text

- **Strings with values are functions,** such as `` remove: (name: string) => `Remove ${name} from daily items` `` in `home.ts`. Keep the arguments; move them where your grammar needs them.
- **One sentence, one key.** Never glue translated pieces together in a component. If your language needs a different word order or ending, change the function in your dictionary, not the component. If a sentence really cannot be translated with the key as it is, open an issue.
- **Dates and numbers follow the language** through `dateFormatter` and `numberFormatter` in `src/lib/i18n.ts`, with the locale from `localeFor`. Do not write dates or numbers into strings by hand. Units stay metric (g, kg, cm, °C) and the clock stays 24-hour in every language.
- **Medical and guidance wording.** Alerts, age guidance and the feed limit carry numbers from sources in [`docs/research`](research). Keep the meaning, every number, the source, and the "ask your pediatrician" caution exactly. Do not soften a "call your pediatrician today" or make a typical value sound like a rule. If you are not sure of a medical term, say so in the pull request.
- **Plain and calm.** Short sentences, no blame ("not logged", not "you forgot"), the same word for the same thing everywhere.
- **Length.** The app is built for a 360 px wide screen. Buttons, tabs, the segments of a switch and card titles must fit. German and other long languages often need a shorter word than the first translation; abbreviations that parents know are fine.

## Look at the result

```sh
pnpm dev
```

Open http://localhost:5173 in the browser's phone view at 360×780 and choose **Try it with demo data**. Switch the language under **Profile → Appearance and entries → Language**; the app reloads. Go through Home, the + sheet, Journal, the day, week and month views, Profile and every settings page, in the light and the dark theme. Look for text that is cut off, wraps badly, or is still in English.

## The checks

```sh
pnpm check        # types: catches missing or extra keys and wrong arguments
pnpm test         # unit tests
pnpm lint         # prettier and eslint (pnpm format fixes the formatting)
pnpm i18n:check   # no Slovak text outside the Slovak dictionary
pnpm build        # the static build
```

`pnpm i18n:check` only looks for Slovak letters (á, č, ľ, š …) in `src`, `static` and `scripts`, outside the Slovak dictionary, its manifest and the test files. It does not catch English or German text written straight into a component, a string you copied but forgot to translate, or a label that is too long. Those you find by looking at the screens.
