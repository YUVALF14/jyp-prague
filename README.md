# JYP Prague · Networking Brunch

[Live website](https://jyp-prague-jan31.lapid-2426.chatgpt.site/) · [Application form](https://jyp-prague-jan31.lapid-2426.chatgpt.site/register) · [Deployment guide](DEPLOYMENT.md)

![JYP Prague Networking Brunch](worker/share-networking-v3.jpg)

Jewish Young Professionals in Prague. Business, finance, technology and entrepreneurship.

## Event and registration

- Sunday, 31 January 2027 · Prague · English. Time, venue and fee to be confirmed.
- The two-step form records applications for individual review. The organising team confirms attendance separately by email. No automated emails are sent by this code.
- February 14 and 28 are availability options, not confirmed events.
- The server closes applications at 23:00 UTC on 31 January 2027. Update the cutoff, calendar entry and page together for future events.

## Editing the site

| File | Purpose |
| --- | --- |
| [worker/page.html](worker/page.html) | Page content, styles, motion, form and calendar |
| [worker/index.js](worker/index.js) | HTTP routes, metadata, validation and database writes |
| [worker/](worker/) | Photos, icons and link previews |
| [drizzle/](drizzle/) | Ordered database migrations |
| [scripts/bundle.mjs](scripts/bundle.mjs) | Asset list for the build |

## Local preview

Use Node.js 24 and Bash. No dependency installation required.

```sh
npm run build
npm run validate
npm run dev
```

Open http://localhost:5173/register. Rebuild and restart after edits. Local submissions disappear on restart.

## Publication status

The live application runs on Sites with a Cloudflare Worker and D1. This repository contains the version 14 source snapshot. A scheduled ChatGPT automation checks the `main` branch hourly and attempts to deploy safe runtime changes to the existing public site after validation. This is polling, not an instant push webhook; the first changed deployment has not yet been verified. Database or security-sensitive edits require manual review, and failed checks keep the live version unchanged. GitHub Pages alone cannot process registrations. See [DEPLOYMENT.md](DEPLOYMENT.md) before moving hosting. Never commit credentials or applicant records.
