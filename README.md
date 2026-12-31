# JYP Prague · First Gathering

[Live website — GitHub Pages](https://jypprague.cz/) · [Application form](https://jyp-prague-jan31.lapid-2426.chatgpt.site/register) · [Deployment guide](DEPLOYMENT.md)

![JYP Prague First Gathering](worker/share-first-gathering-2027-01-30.jpg)

Jewish Young Professionals in Prague. Business, finance, technology and entrepreneurship.

## Event and registration

- Saturday, 30 January 2027 · 11:30 · Beseder Gallery, Prague · English · 350 CZK.
- The two-step form records applications for individual review. The organising team confirms attendance separately by email. No automated emails are sent by this code.
- February 14 and 28 are availability options, not confirmed events.
- The server closes applications at 23:00 UTC on 30 January 2027. Update the cutoff, calendar entry and page together for future events.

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

The public landing page is hosted on GitHub Pages at https://jypprague.cz/. Pushes to `main` trigger GitHub Actions to build and publish from `worker/page.html`; the first deployment succeeded. The application buttons open the existing registration server, which uses Cloudflare D1. No applicant data is stored in this repository. The existing hourly automation is responsible for attempted safe updates to the registration server; GitHub Pages cannot host the database or accept POST registrations. See [DEPLOYMENT.md](DEPLOYMENT.md).
