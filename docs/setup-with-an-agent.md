# Set up Drimo with your coding agent

This page lets an AI coding agent (Claude Code or a similar tool that runs commands in a terminal) do most of the setup for you. The first part is for you. The second part is a runbook written for the agent.

It covers option A, Firebase and Cloudflare, because that is the only way to run Drimo today. For the other options and what each one means for your privacy, see [Ways to run Drimo](ways-to-run.md). The options marked "planned" there are not available yet, and the agent cannot set them up.

## For you

### What you need

- A computer with **git**, **Node.js 22.17 or newer** and **pnpm** installed. The Firebase command-line tool needs Node.js 22 or newer ([Firebase CLI](https://firebase.google.com/docs/cli), checked 2026-12-20). Install pnpm as described on https://pnpm.io/installation.
- A **coding agent** that can run terminal commands in a folder on your computer.
- About an hour, with your phone nearby.

### Accounts you create yourself

- **A Google account for each parent.** Parents sign in to the app with Google.
- **A Google account that owns the Firebase project.** This can be one of the parents' accounts.
- **A Cloudflare account** (the free plan is enough): https://dash.cloudflare.com/sign-up
- A GitHub account is not needed for this route. The agent deploys from your computer.

### What the agent cannot do for you

The agent will stop and ask you to do these, with exact instructions:

- **Anything that needs your own sign-in in a browser:** creating the Firebase project, turning on Google sign-in, creating the Firestore database, adding the app's address to Firebase's authorized domains, downloading the Firebase service account key, and approving `firebase login` and `wrangler login`.
- **Your family's details:** what the app's address should be called.
- **Your yes before anything is created, published or deployed:** publishing the security rules, deploying to Cloudflare, adding secrets, and anything that could cost money or make something public. Nothing in this setup needs a paid plan. If the agent ever suggests upgrading a plan, say no and ask why.

### What the agent will see

Whatever your agent reads is sent to the company that runs the AI model. The runbook keeps the two private keys out of the agent's view: it moves them with commands that never print them. Your Firebase web config (which is public anyway, it ends up in the app) will pass through the agent.

### The prompt to paste

Open a terminal in an empty folder (or in your copy of the repository), start your agent and paste this. Replace `<repository URL>` with the address of the Drimo repository you are using.

```text
Set up Drimo for my family. If the repository is not in this folder yet, clone <repository URL> first.
Then read docs/setup-with-an-agent.md and follow the section "For the agent" step by step.
Ask me before every step that creates, publishes or deploys something, or that could cost money.
When a step needs my browser, stop and tell me exactly what to click.
Never show secrets in the chat, and never commit or push anything.
```

## For the agent

You are setting up option A for one family: a Firebase project for sign-in and data, and a Cloudflare Worker that serves the app and sends push reminders. Every command below was taken from this repository (`README.md`, `.env.example`, `package.json`, `firestore.rules`, `firebase.json`, `wrangler.jsonc`, `src/worker/`). Where a step could not be checked against current documentation, it says so. If a command behaves differently from what is described, stop and tell the person instead of improvising.

### Rules for the agent

1. **pnpm only.** Never run `npm`, `npx` or `yarn`. Use `pnpm dlx firebase-tools …` and `pnpm dlx wrangler …`; no global installs are needed. Wrangler may advertise another Cloudflare CLI (`cf`); do not install it.
2. **No commits, no pushes.** This setup changes no tracked file. Do not commit, push, fork or create repositories unless the person asks for it, and then read [Keep the family's details out of git](#keep-the-familys-details-out-of-git) with them first.
3. **Do not edit tracked files** (`src/`, `firestore.rules`, `wrangler.jsonc`, `firebase.json` and the rest). The family's values go into ignored or excluded files and command-line flags, so a later `git pull` never conflicts.
4. **Never print a secret.** The two secrets are the VAPID private key and the Firebase service account key file. Do not `cat`, `echo`, `grep` or open them in a way that shows their content. Move them with redirects and pipes as shown. Never write them into a file inside the repository. If a secret appears in the chat anyway, tell the person, and make a new one (run the VAPID step again; delete the service account key in the Firebase console and generate a new one).
5. **Ask before acting outside this computer.** Get an explicit yes before: publishing security rules, every `wrangler deploy`, every `wrangler secret put` (it deploys too), creating any cloud resource, and anything that costs money or makes something public.
6. **Human-only steps:** stop, tell the person exactly what to do using the message given in the step, and wait.
7. **When a check fails,** stop at that step, show the person the error (without secrets) and use the step's "If it fails" notes. Do not change the app's code to make a step pass.

Keep a short notes file for later updates, `drimo.family.txt` in the repository folder (excluded from git in step 1). It holds the Firebase project ID, the Worker name and the app's address. It never holds a secret.

### Step 0: check the computer

```sh
git --version
node --version
pnpm --version
```

- **Check:** all three print a version, and Node.js is 22.17 or newer.
- **If it fails:** ask the person to install what is missing (https://nodejs.org, https://pnpm.io/installation). `package.json` names the pnpm version the project uses (`packageManager`); if `pnpm install` later refuses because of the version, show the person the message.

### Step 1: get the code and exclude the family's files

If the folder has no copy of the repository yet, clone the URL the person gave you and work inside it:

```sh
git clone <repository URL> drimo
cd drimo
```

Do not fork the repository on GitHub. Then add the family's own files to this clone's local exclude list (this file is not tracked, so nothing changes in the repository):

```sh
printf '%s\n' drimo.family.txt >> .git/info/exclude
```

- **Check:** `git check-ignore -v .env drimo.family.txt` prints both names. `.env` comes from `.gitignore`, the other from `.git/info/exclude`.
- **Check:** `git status --porcelain` prints nothing.

### Step 2: install and run the checks

```sh
pnpm install
pnpm check
pnpm test
pnpm lint
pnpm build
```

- **Check:** each command exits with status 0.
- **If it fails:** on an unchanged copy this means a problem in the release, not in the setup. Show the person the error and stop; do not edit the code.

Then let the person look at the demo:

```sh
pnpm dev
```

Run it in the background. **Check:** `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/` prints `200`. Ask the person to open http://localhost:5173 in a browser at phone width and tap "Try it with demo data". Stop the dev server afterwards.

### Step 3: the Firebase project (human-only)

Send the person this message:

> Please do these steps at https://console.firebase.google.com, signed in with the Google account that should own the project. The menu names may differ slightly from what I write.
>
> 1. Create a new project. You can turn Google Analytics off; Drimo does not use it.
> 2. Authentication → Sign-in method: enable **Google** and save.
> 3. Firestore Database: create a database in **production mode**, in a region near you. The region cannot be changed later.
> 4. Project settings → Your apps: add a **Web** app. You do not need Firebase Hosting. Keep the page with the `firebaseConfig` values open.
> 5. Tell me the project ID. Then either paste the six `firebaseConfig` values here (they are public, they end up in the app anyway), or tell me to read them with the Firebase command-line tool.

If the person wants you to read the config yourself:

```sh
pnpm dlx firebase-tools login
pnpm dlx firebase-tools projects:list
pnpm dlx firebase-tools apps:list WEB -P <project-id>
pnpm dlx firebase-tools apps:sdkconfig WEB <app-id> -P <project-id>
```

`firebase login` opens a browser for the person to approve (human-only). On a machine without a local browser use `pnpm dlx firebase-tools login --no-localhost`.

- **Check:** `projects:list` shows the project ID the person named.
- **If it fails:** a missing project usually means the CLI is signed in to another Google account; `pnpm dlx firebase-tools login:list` shows which.

Write the project ID into `drimo.family.txt`.

### Step 4: the `.env` file

```sh
test -f .env || cp .env.example .env
```

Fill in the six Firebase lines from the web app config:

| `firebaseConfig` key | `.env` line                         |
| -------------------- | ----------------------------------- |
| `apiKey`             | `VITE_FIREBASE_API_KEY`             |
| `authDomain`         | `VITE_FIREBASE_AUTH_DOMAIN`         |
| `projectId`          | `VITE_FIREBASE_PROJECT_ID`          |
| `storageBucket`      | `VITE_FIREBASE_STORAGE_BUCKET`      |
| `messagingSenderId`  | `VITE_FIREBASE_MESSAGING_SENDER_ID` |
| `appId`              | `VITE_FIREBASE_APP_ID`              |

Leave `VITE_VAPID_PUBLIC_KEY` empty for now (step 9).

- **Check:** `grep -cE '^VITE_FIREBASE_[A-Z_]+=.+' .env` prints `6`, and `grep -c 'your-project' .env` prints `0` (grep exits with status 1 when the count is 0; that is the expected result here) (`.env.example` comes with placeholder values in three of the lines).
- **Check:** `git status --porcelain` still prints nothing.

### Step 5: the security rules

`firestore.rules` is published exactly as it is in the repository. Do not edit it: there are no accounts to fill in. Tell the person what it means:

> The first person who signs in and sets up the baby owns this copy of the app; after that nobody else can start a family in your project. Everyone else joins with an invitation link you make in the app, which works once. So set the baby up yourself right after the app is deployed (step 10).

Publishing the rules changes the live project, so ask for a yes. Then use one of these:

- **With the CLI** (after `firebase login` from step 3):

  ```sh
  pnpm dlx firebase-tools deploy --only firestore -P <project-id>
  ```

  The `--only firestore` option is from the CLI's own help (version 16.0.1); this exact command was not run against a real project when this guide was written.

- **By hand** (human-only): the person opens Firestore Database → Rules in the console, replaces everything with the content of `firestore.rules`, and publishes.

- **Check:** `git status --porcelain` still prints nothing (the rules file was not edited).
- **If it fails:** an error about a missing database means step 3.3 was not done.

### Step 6: sign-in on the computer (optional)

Firebase projects created after 28 April 2025 no longer include `localhost` in the authorized domains ([Firebase docs](https://firebase.google.com/docs/auth/web/email-link-auth), checked 2026-12-20). To try sign-in on the computer before deploying, the person adds `localhost` under Authentication → Settings → Authorized domains (human-only). Then run `pnpm dev` and ask them to sign in with Google. You can skip this step and test on the phone after step 8.

### Step 7: deploy the Worker to Cloudflare

Ask the person:

> What name should the app's address have? It becomes https://NAME.YOUR-SUBDOMAIN.workers.dev. Use lowercase letters, digits and dashes. Leave your family name out if you don't want it in the address.

Write the name into `drimo.family.txt`. Then sign in to Cloudflare (the person approves in the browser, human-only):

```sh
pnpm dlx wrangler login
pnpm dlx wrangler whoami
```

- **Check:** `whoami` shows the person's Cloudflare account.

Build with the `.env` values, and check that the Firebase config made it into the build:

```sh
pnpm build
grep -rlq "<project-id>" build && echo "config found"
```

- **Check:** it prints `config found`. If not, `.env` was not filled in before the build.

Ask for a yes, then deploy. The `--name` flag sets the Worker's name without editing `wrangler.jsonc`:

```sh
pnpm dlx wrangler deploy --name <worker-name>
```

- **Check:** the output ends with the address of the Worker on `workers.dev` and lists the cron schedule `* * * * *` (the reminder job, once a minute). Write the address into `drimo.family.txt`.
- **Check:** `curl -s -o /dev/null -w '%{http_code}\n' https://<address>/journal` prints `200` (any path serves the app).
- **If it fails:** if wrangler says the account has no `workers.dev` subdomain, ask the person to open Workers & Pages in the Cloudflare dashboard once and set one up, then deploy again. (This behaviour was not verified for current wrangler versions.)

`wrangler.jsonc` sets `VAPID_SUBJECT` to `mailto:you@example.com`. That only matters for reminders; step 9 replaces it with the app's address at deploy time.

### Step 8: authorize the app's address (human-only)

Send the person this message:

> In the Firebase console, open Authentication → Settings → Authorized domains, choose Add domain, and enter `<worker-name>.<subdomain>.workers.dev` (without https://). Without this, signing in fails with `auth/unauthorized-domain`.

### Step 9: push reminders (optional)

Ask whether the person wants reminders that arrive when the app is closed. If not, skip to step 10.

Make a folder for secrets outside the repository and create the key pair there. Do not print the file.

```sh
mkdir -p ~/drimo-secrets && chmod 700 ~/drimo-secrets
node scripts/vapid-keys.mjs > ~/drimo-secrets/vapid.txt
chmod 600 ~/drimo-secrets/vapid.txt
```

`scripts/vapid-keys.mjs` is what `pnpm vapid` runs; calling it directly keeps pnpm's own output out of the file. The file has a line `VITE_VAPID_PUBLIC_KEY=…` (public) and one line of JSON (the private key).

Copy the public line into `.env`. It is safe to read: `grep '^VITE_VAPID_PUBLIC_KEY=' ~/drimo-secrets/vapid.txt`. Replace the empty `VITE_VAPID_PUBLIC_KEY=` line in `.env` with it.

- **Check:** `grep -c '^VITE_VAPID_PUBLIC_KEY=.\+' .env` prints `1`.

Send the person this message (human-only):

> In the Firebase console, open Project settings → Service accounts and choose "Generate new private key". Save the file into the folder `~/drimo-secrets` and tell me its file name. This key can read and change all of the project's data: treat it like a password and never send it to anyone.

Ask for a yes (each command below deploys a new version of the Worker), then add both secrets. The values go from the files straight into Cloudflare:

```sh
grep '^{' ~/drimo-secrets/vapid.txt | pnpm dlx wrangler secret put VAPID_PRIVATE_KEY --name <worker-name>
pnpm dlx wrangler secret put FIREBASE_SERVICE_ACCOUNT --name <worker-name> < ~/drimo-secrets/<key-file>.json
```

Wrangler accepts a secret on standard input ([wrangler commands](https://developers.cloudflare.com/workers/wrangler/commands/workers/), checked 2026-12-20). Passing it through `pnpm dlx` was not tested when this guide was written.

- **Check:** `pnpm dlx wrangler secret list --name <worker-name>` lists `VAPID_PRIVATE_KEY` and `FIREBASE_SERVICE_ACCOUNT`. It shows names only.

Rebuild (the public key is built into the app) and deploy again with the app's address as the push contact:

```sh
pnpm build
pnpm dlx wrangler deploy --name <worker-name> --var VAPID_SUBJECT:https://<address>
```

The `--var` flag was checked with `wrangler deploy --dry-run` (wrangler 4.176.0). Use the same two flags on every later deploy, or the subject goes back to the placeholder.

Ask the person whether to keep the key files in `~/drimo-secrets` (needed only to set the secrets again) or delete them. Cloudflare keeps its own copy.

- **If it fails:** `pnpm dlx wrangler tail <worker-name>` streams the Worker's logs. The line `push: secrets not set, see docs/self-hosting.md` means a secret is missing. Whether `tail` shows the scheduled runs was not verified.

### Step 10: the phones (human-only)

Send the person this message:

> 1. On the phone of the parent who creates the family, open the app's address in Chrome, tap **Sign in with Google** and choose that account. Set up the baby.
> 2. In Chrome's menu choose **Add to Home screen** (or Install app) and open the app from the home screen from now on.
> 3. Open Profile → **Family and sharing** → **Invite to the family**, choose **Parent**, and send the link to the other parent. They open it on their phone, sign in with Google and tap **Join**. The link works once, within 7 days.
> 4. If you set up reminders: on each phone open Profile → **Notifications**, turn on **Notifications on this phone**, allow notifications, and tap **Send a test notification**. It should arrive within about a minute.

The app is built for Chrome and Samsung Internet on Android; iOS is untested (see the README).

### Verification checklist

- [ ] `pnpm check`, `pnpm test`, `pnpm lint` and `pnpm build` pass.
- [ ] The demo opens at http://localhost:5173.
- [ ] `git status --porcelain` prints nothing: no family file, key or `.env` is tracked.
- [ ] The app's address opens on the phone and Google sign-in works.
- [ ] The first parent created the family; the second parent joined with the invitation link.
- [ ] An entry made on one phone shows on the other within a few seconds.
- [ ] If reminders are set up: the test notification arrived on each phone.
- [ ] `drimo.family.txt` holds the project ID, the Worker name and the address, and no secret.

### Updating later

```sh
git status --porcelain            # must print nothing
git rev-parse --short HEAD        # note the current version
git pull
pnpm install
pnpm check && pnpm test && pnpm lint && pnpm build
git diff <noted-version> HEAD -- firestore.rules
```

- If `firestore.rules` changed, publish the new file as in step 5, after the person says yes.
- Ask for a yes, then deploy with the same name and subject as before (from `drimo.family.txt`):

  ```sh
  pnpm dlx wrangler deploy --name <worker-name> --var VAPID_SUBJECT:https://<address>
  ```

  Leave out `--var …` if reminders were not set up. Secrets stay in Cloudflare across deploys.

- An installed app takes the new version by itself when it is next opened or put away. A phone in use shows a **New version · update** pill instead.

### If something goes wrong

| What the person sees                                                          | Likely cause                                                           | What to do                                                                                                                                          |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| "The address … isn’t allowed in Firebase"                                     | The address is not authorized in Firebase (`auth/unauthorized-domain`) | Step 8 (or step 6 for `localhost`)                                                                                                                  |
| "Google sign-in isn’t turned on in Firebase."                                 | The Google provider is not enabled                                     | Step 3.2                                                                                                                                            |
| "Ask for an invitation" instead of the baby setup                             | This copy already has its family and the account is not in it          | A parent sends an invitation; if nobody should have set it up yet, delete the `install` and `workspaces` collections in the console and start again |
| "The invitation was already used or has expired. Ask a parent for a new one." | The link is older than 7 days, or someone already joined with it       | A new invitation                                                                                                                                    |
| No **Sign in with Google** button; "This copy has no sign-in set up, …"       | `.env` was empty when the app was built                                | Step 4, then build and deploy again                                                                                                                 |
| Home warns that reminders stopped                                             | The reminder job ran before and has stopped                            | The logs with `wrangler tail`; check the Firebase key still exists                                                                                  |
| The test notification never arrives                                           | A secret is missing: the reminder job stops before it does anything    | `wrangler secret list` (step 9), then the logs with `wrangler tail`                                                                                 |
| A Firebase CLI command fails at once                                          | Node.js older than 22, or signed in to another account                 | Step 0; `pnpm dlx firebase-tools login:list`                                                                                                        |

### Keep the family's details out of git

This setup puts nothing personal into a tracked file. The Worker name and push contact go in as command-line flags, `.env` is ignored, and the notes file `drimo.family.txt` is excluded in step 1. So the clone can follow the public repository with `git pull`.

If the person wants their own repository on GitHub, for example to deploy with Cloudflare's Git integration (Route B in the [self-hosting guide](self-hosting.md)), tell them first:

- A fork of a public repository is always public and its visibility cannot be changed ([GitHub docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-permissions-and-visibility-of-forks), checked 2026-12-20).
- If they want the repository private, it has to be a new private repository with a copy of the code, not a fork. Creating it and pushing to it need their yes.
- With Cloudflare's Git integration, the `VITE_…` values must also be entered as build variables in the Cloudflare dashboard (human-only), because `.env` is not in the repository.
