# Host Drimo for your family

This guide is for a parent who wants to run Drimo for their own family and do the steps by hand. You do not need to be a developer. You need to copy some values between web pages, fill in one text file and type a few commands.

Drimo has no central server. Your copy runs in your own free Firebase project (sign-in and data) and your own free Cloudflare account (the app's address and the push reminders). People get in only with an invitation from you, and the maintainer sees nothing.

Other pages that may help:

- [Ways to run Drimo](ways-to-run.md) compares the options and says which company can see what.
- [Set up Drimo with your coding agent](setup-with-an-agent.md) is the same setup as a runbook for an AI coding agent.
- [Using Drimo](using-drimo.md) is the guide to the app itself, for everyone in the family.
- [Make it yours](customizing.md) is for afterwards: the copy is your own, so you can change colours, texts and cards.

Google and Cloudflare rename their menus from time to time. The menu names in **bold** are the ones used at the time of writing; if one is missing, look for a similar name.

## What you need

- **A Google account for each person who will use the app.** Everyone signs in with Google. One of these accounts can also own the Firebase project.
- **A Cloudflare account** on the free plan: https://dash.cloudflare.com/sign-up
- **A computer** with **git**, **Node.js 22.17 or newer** (https://nodejs.org) and **pnpm** (https://pnpm.io/installation). The project names its pnpm version in `package.json` (`packageManager`).
- **A GitHub account**, only if you choose Route B in step 6.
- **An Android phone with Chrome** for each parent. iOS is untested.
- About an hour, with your phone nearby.

**What it costs.** For one family the free plans are enough, and Firebase's free plan (Spark) needs no payment method. The reminder job runs once a minute and uses about 1,440 of the 50,000 free Firestore reads a day. [Ways to run Drimo](ways-to-run.md#option-a-firebase-and-cloudflare-available) has the numbers and their sources. If a console ever asks you to upgrade to a paid plan for these steps, stop: none of them needs one.

## Step 1: try the demo

1. Open a terminal and get the code:

   ```sh
   git clone <repository URL> drimo
   cd drimo
   pnpm install
   pnpm dev
   ```

   Replace `<repository URL>` with the address of the Drimo repository (on GitHub: the green **Code** button). If you choose Route B in step 6, you can clone your fork instead.

2. Open http://localhost:5173 in a browser. Make the window narrow, like a phone.
3. Tap **Try it with demo data**. You should see a made-up family with entries.

The demo keeps everything in this browser only. Do not keep real records in it. Stop `pnpm dev` with Ctrl+C when you are done.

### Optional: try sign-in and invitations without a real project

The repository can run the whole app against the Firebase emulators on your computer. This needs Java 25 or newer, as `pnpm test:rules` does.

1. In one terminal run `pnpm emulators`. Leave it running.
2. In a second terminal run `pnpm dev:emulators` and open http://localhost:5173.
3. Tap **Sign in with Google**. The emulator shows its own sign-in page instead of Google's. Add an account with any made-up address and set up a baby.
4. Invite a second person (step 8 shows how) and open the link in a private window. Sign in there with another made-up address and tap **Join**.

The same rules apply as in a real project: the first account owns the family, and a second one gets in only through the invitation. Nothing reaches the internet, and the data is gone when you stop the emulators.

## Step 2: create the Firebase project

Go to https://console.firebase.google.com and sign in with the Google account that should own the project.

1. Create a new project. You can turn Google Analytics off; Drimo does not use it.
2. Open **Authentication → Sign-in method**, enable **Google** and save.
3. Open **Firestore Database** and create a database in **production mode**, in a region near you. The region cannot be changed later.
4. Open **Project settings → Your apps** and add a **Web** app. You do not need Firebase Hosting.
5. Keep the page with the `firebaseConfig` values open for step 3.

## Step 3: put the config into `.env`

Route A in step 6 builds the app from this file. With Route B you still need these six values, so do this step either way.

1. In the `drimo` folder, copy the example file:

   ```sh
   cp .env.example .env
   ```

2. Open `.env` in a text editor and fill in the six Firebase lines from the `firebaseConfig` values:

   | `firebaseConfig` key | `.env` line                         |
   | -------------------- | ----------------------------------- |
   | `apiKey`             | `VITE_FIREBASE_API_KEY`             |
   | `authDomain`         | `VITE_FIREBASE_AUTH_DOMAIN`         |
   | `projectId`          | `VITE_FIREBASE_PROJECT_ID`          |
   | `storageBucket`      | `VITE_FIREBASE_STORAGE_BUCKET`      |
   | `messagingSenderId`  | `VITE_FIREBASE_MESSAGING_SENDER_ID` |
   | `appId`              | `VITE_FIREBASE_APP_ID`              |

3. Replace all three `your-project` placeholders. Leave `VITE_VAPID_PUBLIC_KEY` empty for now (step 9).

These values are public: they end up inside the app. `.env` is ignored by git anyway.

**To sign in on the computer before you deploy** (optional): in Firebase open **Authentication → Settings → Authorized domains** and add `localhost`. Projects created after 28 April 2025 do not include it. Then `pnpm dev` offers Google sign-in.

## Step 4: publish the security rules

The security rules in `firestore.rules` decide who can read and write what. You publish them exactly as they are: there is nothing in them to edit, and no e-mail address goes into any file.

What they do:

- **The first person who signs in and sets up a baby owns this copy.** After that nobody else can start a family in your project.
- **Everyone else joins with an invitation link** that a parent makes in the app. A link works once, for one person, within 7 days.
- A parent can remove a member at any time in the app (step 8).

Publish them by hand:

1. Open `firestore.rules` in a text editor and copy all of it.
2. In Firebase open **Firestore Database → Rules**, select everything there and paste.
3. Choose **Publish**.

Or with the command line:

```sh
pnpm dlx firebase-tools login
pnpm dlx firebase-tools deploy --only firestore -P <project-id>
```

This command was not run against a real project when this guide was written.

**Do step 8 soon after step 6.** Between the moment your app has an address and the moment you set up the baby, anyone who knew the address could set one up first. Nobody does know it, but don't leave it for next week. If it ever happens, delete the `install` and `workspaces` collections in **Firestore Database → Data** and start again.

## Step 5: choose a name for the address

The app's address will be `https://NAME.YOUR-SUBDOMAIN.workers.dev`. Pick `NAME` now: lowercase letters, digits and dashes. Leave your family name out if you don't want it in the address. Below it is called `<worker-name>`; `wrangler.jsonc` uses `drimo`.

## Step 6: deploy to Cloudflare

There are two routes. Both put the same app on the same kind of address.

|                        | Route A: from your computer                               | Route B: from a fork on GitHub                             |
| ---------------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| Where the app is built | On your computer                                          | On Cloudflare                                              |
| The `VITE_…` values    | In `.env`                                                 | Typed again as build variables in Cloudflare               |
| A GitHub repository    | Not needed                                                | Your fork, which is public                                 |
| Updates                | You run four commands (see "Updating to a newer version") | You sync the fork on GitHub; Cloudflare builds and deploys |
| Risk to watch          | Forgetting `--name` and `--var` on a later deploy         | Committing `.env` or a key to the public fork              |

### Route A: from your computer

1. Sign in to Cloudflare. A browser window opens for you to approve:

   ```sh
   pnpm dlx wrangler login
   pnpm dlx wrangler whoami
   ```

   `whoami` should show your Cloudflare account.

2. Build the app with your `.env`:

   ```sh
   pnpm build
   ```

3. Deploy it under your name:

   ```sh
   pnpm dlx wrangler deploy --name <worker-name>
   ```

4. The output should end with your `workers.dev` address and list the schedule `* * * * *` (the reminder job). Write the address down.
5. If wrangler says the account has no `workers.dev` subdomain, open **Workers & Pages** in the Cloudflare dashboard once, set one up, and deploy again. (The runbook notes this was not verified with current wrangler versions.)

`--name` sets the Worker's name without editing `wrangler.jsonc`, so a later `git pull` never conflicts. Use the same name on every deploy.

### Route B: from a fork on GitHub

1. On GitHub, fork the Drimo repository. Your fork is public.
2. In Cloudflare open **Workers & Pages → Create → Import a repository**, connect GitHub and choose your fork.
3. Name the Worker `drimo`, the `name` in `wrangler.jsonc`. Cloudflare expects the two to match. To use the name you picked, change `name` in your fork too; an unchanged fork syncs without conflicts, so `drimo` is simpler.
4. Set the build command to `pnpm build` and the deploy command to `pnpm dlx wrangler deploy`.
5. Add each of the six `VITE_FIREBASE_…` lines from step 3 as a **build variable** (at the time of writing under the Worker's **Settings → Build**). `.env` is not in the repository, so the build cannot see it.
6. Start the deploy. When it finishes, Cloudflare shows the Worker's `workers.dev` address. Write it down.
7. If you added the build variables after the first build, build again (for example by retrying the last build in the Worker's deployments); otherwise the app has no sign-in and offers only the demo.

Never commit `.env` or any key to the fork. If you want a private repository, it has to be a new private repository with a copy of the code, not a fork. This route was not tested end to end for this guide; if Cloudflare complains about the Node.js or pnpm version, `package.json` lists what the project needs.

## Step 7: allow the app's address in Firebase

1. In Firebase open **Authentication → Settings → Authorized domains** and choose **Add domain**.
2. Enter the address without `https://`, for example `drimo.your-subdomain.workers.dev`.

Without this, signing in on the phone fails with `auth/unauthorized-domain`.

## Step 8: set up the phones

On your own phone, first:

1. Open the app's address in Chrome and tap **Sign in with Google**.
2. Set up the baby: "Who’s new here?", then "How is the baby fed?", then **Start**.
3. In Chrome's menu **⋮** choose **Add to Home screen** (or **Install app**). From now on open the app from its icon.
4. Open **Profile → Family and sharing → Invite to the family**. Under "Who are you inviting?" choose **Parent**.
5. Send the link to the other parent. It works once, within 7 days.

On the other parent's phone:

1. Open the link in Chrome and tap **Sign in with Google**.
2. Check the role and tap **Join**.
3. Add the app to the home screen as above.
4. Log a diaper on one phone. It should appear on the other within a few seconds.

**Grandparents, a babysitter.** Invite them the same way and choose a role:

- **Parent**: logs, sets up, invites and shares. Two at most.
- **Caregiver**: logs and edits entries. No settings, export or invitations.
- **Viewer**: sees everything live, logs nothing.

A family can have up to 2 parents and 6 others. Send each link only to the person it is for: until it is used, whoever opens it and signs in joins. If someone you don't know appears in **Family and sharing**, remove them.

Someone who opens the app's address without an invitation sees "Ask for an invitation" and nothing else.

In **Family and sharing** a parent can also tap a member to change their role or **Remove from the family**, and can **Create a link for a doctor or family**: a read-only copy of the report that expires by itself.

## Step 9: push reminders (optional)

The phones plan the reminders and store them in Firestore. Every minute the Worker sends the ones that are due, even when the app is closed. This needs two keys that must stay secret.

1. On your computer run `pnpm vapid`. It prints a public key line, `VITE_VAPID_PUBLIC_KEY=…`, and a private key (one line of JSON). Nothing is saved; keep the terminal open.
2. Put the public line into `.env` (Route A) or add `VITE_VAPID_PUBLIC_KEY` as a build variable (Route B).
3. In Firebase open **Project settings → Service accounts** and choose **Generate new private key**. A JSON file downloads. It can read and change all of the project's data: treat it like a password.
4. In Cloudflare open your Worker, then **Settings → Variables and Secrets**, and add two values of type **Secret**:
   - `VAPID_PRIVATE_KEY`: the one line of JSON from step 1.
   - `FIREBASE_SERVICE_ACCOUNT`: the whole content of the downloaded JSON file.
5. Set the push contact, `VAPID_SUBJECT`, to your app's address, and deploy again:
   - Route A: `pnpm build`, then `pnpm dlx wrangler deploy --name <worker-name> --var VAPID_SUBJECT:https://<address>`. Use both flags on every later deploy, or the contact goes back to the placeholder in `wrangler.jsonc`.
   - Route B: change the deploy command to `pnpm dlx wrangler deploy --var VAPID_SUBJECT:https://<address>` and build again. (The runbook checked `--var` with a dry run; it was not tried in Cloudflare's builds.)
6. Delete the downloaded key file, or keep it somewhere safe outside the repository. Cloudflare keeps its own copy, and secrets stay across deploys.

On each phone:

1. Open the app. If a **New version · update** pill shows at the top, tap it.
2. Open **Profile → Notifications** and turn on **Notifications on this phone**. Allow notifications when Chrome asks.
3. Tap **Send a test notification**. "Notifications are working" should arrive within about a minute.

Each phone has its own reminder settings. Route A can also add the secrets from the terminal without showing them on screen: see [step 9 of the runbook](setup-with-an-agent.md#step-9-push-reminders-optional).

## Backups

Your entries live in your Firebase project. The app makes no backups by itself, so save your own.

**Save a backup.** On a parent's phone open **Profile → Data and export → Save a backup**. It downloads one JSON file with every entry and the baby's profile, named like `<name>-backup-2026-12-20.json`. Save one every week or two and keep a copy off the phone. A timer that is still running is not in it.

**Restore.** Open **Profile → Data and export → Restore from a backup** and choose the file. The app shows what it will do before anything changes:

- entries that are missing are added, and deleted ones come back;
- an entry that is already here is never changed, so restoring twice does nothing the second time;
- "Also the profile and settings" also restores the name, date of birth, photo, feed limit, daily items and entry types.

Restoring needs internet, and only parents can do it. Each entry keeps who logged it if that person is a member of this family, matched by name; otherwise it is saved under your name.

**Moving to a new Firebase project.** Save a backup in the old app. Set up the new project and deploy (steps 2 to 7). Start the family, invite the other parent and wait until they have joined, so their entries keep their name. Then restore, with "Also the profile and settings" on.

## Updating to a newer version

**Route A:**

```sh
git status --porcelain            # must print nothing
git rev-parse --short HEAD        # write down this version
git pull
pnpm install
git diff <old-version> HEAD -- firestore.rules
pnpm build
pnpm dlx wrangler deploy --name <worker-name> --var VAPID_SUBJECT:https://<address>
```

Leave out `--var …` if you did not set up reminders.

**Route B:** first look at the history of `firestore.rules` in the original repository to see whether it changed since your last update. Then on GitHub open your fork and choose **Sync fork → Update branch**. Cloudflare builds and deploys the new version by itself.

**If `firestore.rules` changed**, publish it again as in step 4 before you deploy (Route B: before you sync).

**On the phones** there is nothing to do. The app takes the new version by itself when it is opened, or the next time it is put away. If a phone is in use at that moment, a **New version · update** pill appears at the top instead; a tap on it updates at once.

## Troubleshooting

| What you see                                                                                                             | Likely cause                                                                       | What to do                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| "The address … isn’t allowed in Firebase (Authentication → Settings → Authorized domains)." (`auth/unauthorized-domain`) | The address is not in the authorized domains                                       | Step 7, or `localhost` in step 3                                                                                        |
| "Google sign-in isn’t turned on in Firebase."                                                                            | The Google provider is not enabled                                                 | Step 2.2                                                                                                                |
| "The browser blocked the sign-in window. Allow pop-ups for this site and try again."                                     | Pop-ups are blocked                                                                | Allow pop-ups for the address in Chrome                                                                                 |
| No **Sign in with Google** button, and "This copy has no sign-in set up, so it runs on demo data only. …"                | The app was built without the `VITE_FIREBASE_…` values                             | Route A: fill in `.env` (step 3), build and deploy. Route B: build variables, then build again                          |
| "Ask for an invitation" instead of the baby setup                                                                        | This copy already has its family, and this account is not in it                    | A parent sends an invitation (step 8). If you are the owner and nobody should have set it up yet, see the end of step 4 |
| "The invitation was already used or has expired. Ask a parent for a new one."                                            | The link is older than 7 days, or someone already joined with it                   | Ask for a new invitation                                                                                                |
| "Couldn’t load the account. Check your connection." or "Couldn’t create the family."                                     | No connection, or the Firestore database was not created                           | Check the connection, then step 2.3                                                                                     |
| "You no longer have access to this family. Ask a parent for a new invitation."                                           | A parent removed this account                                                      | A parent sends a new invitation                                                                                         |
| "Sign-in failed (…)."                                                                                                    | Another Firebase error; the code in brackets says which                            | Check the six values in step 3                                                                                          |
| "This browser doesn’t support notifications. …" on a phone with Chrome                                                   | The app was built without `VITE_VAPID_PUBLIC_KEY`, or the phone has an old version | Step 9.2, build and deploy; tap **New version · update**                                                                |
| "Notifications are blocked for this site. …"                                                                             | Notifications were denied once                                                     | Allow them in the phone's app settings                                                                                  |
| The test notification never arrives                                                                                      | A secret is missing or wrong, so the job stops before it sends                     | Check both secrets in step 9.4; look at the Worker's logs                                                               |
| On Home: "Notifications aren’t working" or "Notifications can’t be sent"                                                 | The reminder job stopped, or the push service refused a message                    | Check the Worker exists and its secrets; the keys from step 9.1 must be from the same pair                              |

The Worker's logs are in the Cloudflare dashboard under your Worker, or with `pnpm dlx wrangler tail <worker-name>`. The line `push: secrets not set, see docs/self-hosting.md` means a secret is missing.

## Removing everything

1. Save a backup first if you may want the entries later.
2. In Cloudflare open your Worker, then **Settings**, and delete it. The address stops working and reminders stop.
3. In Firebase open **Project settings** and delete the project. This deletes every entry and every report link. At the time of writing, Google keeps a deleted project recoverable for a while before it is gone for good.
4. Route B: delete your fork on GitHub if you like.
5. Delete any key files you kept from step 9.

On each phone the app's icon and the copy that Chrome keeps for offline use stay until you remove them: press and hold the icon to uninstall it, and in Chrome clear the site's data for the app's address.

## Known limits

- **Android first.** Built for Chrome and Samsung Internet on Android. iOS is untested.
- **One baby per family.**
- **Up to 2 parents and 6 others** (caregivers and viewers).
- **One family per copy.** A second family needs its own Firebase project.
- **Your data sits with Google.** It is in your own project and only your family's accounts can read it, but it is not end-to-end encrypted. See [Ways to run Drimo](ways-to-run.md).
- **A fork is public.** Nothing personal has to be in it; keep `.env` and keys out of it.
