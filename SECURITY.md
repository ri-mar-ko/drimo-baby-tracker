# Security

Drimo holds a family's records about their child. Please report a security problem privately, so it can be fixed before it is public.

## How to report

Use GitHub's private reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Only the maintainer sees the report.

Please include:

- what the problem is and what someone could do with it,
- the steps to see it, using the demo data or a test project,
- the commit or version you looked at.

**Never include real family data** in a report: no real names, birth dates, photos, entries, e-mail addresses, Firebase project IDs or keys. If you found the problem in your own deployment, describe it with made-up values.

This is a spare-time project with one maintainer. You can expect a first answer within about two weeks.

## What is in scope

- The Firestore rules in this repository (`firestore.rules`): reading or changing a family's data without being a member, or doing more than a role allows.
- The Cloudflare Worker (`src/worker`): the reminder cron and how it uses its secrets.
- The web app: anything that lets one person read another family's data, an invitation or share link that admits more than it should, or stored content that runs as script.
- Secrets or private data that ended up in the repository or its history.

## What is not in scope

- Someone else's deployment. Each family hosts its own copy; the maintainer runs no service for others and has no access to their data. Report a problem in a deployment to the person who runs it.
- A deployment that changed the rules, published its keys or skipped the setup steps.
- Firebase and Cloudflare themselves. Report those to Google or Cloudflare.

## What a family member can do

The rules keep strangers out and hold each role to its part. Inside a family they assume the people you invite mean well, so these are by design and not vulnerabilities:

- A caregiver can change or delete any entry, as a parent can. Deleted entries can be brought back from a backup (Profile → Data and export); changed ones are not put back by a restore.
- Any member, a viewer too, can overwrite another phone's reminder subscription, which stops that phone's reminders until it opens the app again.
- A parent can change every setting, role and member except the person who started the family, who always stays a parent.
- A report link shows its snapshot to whoever has the link until it expires or a parent cancels it, also after the parent who made it has left.

## If you host Drimo

- Keep the two private keys (`VAPID_PRIVATE_KEY`, `FIREBASE_SERVICE_ACCOUNT`) as Cloudflare secrets. Never commit them.
- Publish the rules from this repository unchanged, and publish them again after an update that changes them. `pnpm test:rules` runs the rules' tests in the Firestore emulator.
- Set the baby up yourself right after the first deploy: the first person who does owns the installation. Until then, anyone who knew the address could.
- An invitation link is a key until it is used or a week has passed. Send it only to the person it is for, and remove anyone you don't know from Family and sharing.
- The values in `.env` are public by design (they are in the built app). Access is decided by the Firestore rules, not by hiding them.
