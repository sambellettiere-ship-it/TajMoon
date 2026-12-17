# Taj Night Viewing Planner (TajMoon)

Live at https://www.tajmahalnightviewing.com

A planner for the Taj Mahal's full moon night viewing, built on the same stack
as PR Bio Bay Planner (Node + Express, no build step).

| Page | URL |
| --- | --- |
| Calendar, rules, tours, FAQ | `/` |
| 12-month list of viewing dates (SEO page for "taj mahal night viewing dates 2027") | `/taj-mahal-night-viewing-dates` |

## What it does

- Works out every month's viewing nights from the ASI's published rule: the full
  moon night plus two nights either side, **minus Fridays** (the Taj is closed)
  **and Ramadan** (night viewing is suspended).
- Rates all **8 batches** (8:00 PM–midnight, 30 minutes each) by how high the moon
  is, and recommends the earliest batch with the moon high enough to light the
  Taj. On nights after the full moon, the moon rises later, so early batches can
  have it barely above the trees.
- Shows when tickets go on sale (7 days ahead on asi.paygov.org.in), sunrise and
  sunset, moonrise, and a 16-day forecast for 8 PM–midnight with **visibility**,
  because winter fog around Agra can hide the Taj completely.
- Monetizes with Viator (Delhi–Agra day trips, sunrise tours, Agra sights) and
  Vrbo (stays in Agra), using the same partner IDs as the PR site.
- Emails subscribers about 10 days before each viewing window, just before
  tickets open (Resend + GitHub Action, same setup as the PR site).

## Run it

```bash
npm install
npm start            # http://localhost:3000
```

## Before launch

1. **Point the domain** (tajmahalnightviewing.com, plus www) at the host. `SITE_URL` and `SITE_NAME` already default to it; set them only to override.
2. **Analytics** run through Google Tag Manager (`GTM-TJMJ4GXM`, override with
   `GTM_ID`). In GTM, add a Google tag with the site's GA4 measurement ID, then
   one GA4 Event tag fired by a Custom Event trigger matching
   `affiliate_click|portal_click|newsletter_signup|day_open`, with event name
   `{{Event}}` and Data Layer Variables for `partner`, `item`, `night`,
   `ticket_status`, `placement` and `viewing`. In GA4, mark `affiliate_click`
   and `newsletter_signup` as key events. Don't also set `GA_MEASUREMENT_ID`,
   or page views are counted twice.
3. **Search Console**: add the site, submit `/sitemap.xml`.
4. **Email (optional)**: host variables `RESEND_API_KEY`, `RESEND_SEGMENT_ID`;
   GitHub secrets `RESEND_API_KEY`, `RESEND_FROM`, `RESEND_SEGMENT_ID`,
   `MAIL_POSTAL_ADDRESS`; repository variables `SITE_URL`, `SITE_NAME`.
   Preview with `npm run email:preview`.

## Ticket status (sold out / selling fast)

The ASI portal blocks automated requests, so the site doesn't scrape it. Instead,
every on-sale night shows a **Check seats on the ASI portal** button with
how-to steps, and you record what you see by hand:

```bash
npm run tickets                                     # list what's recorded
npm run tickets -- 2026-12-22 sold-out              # whole night sold out online
npm run tickets -- 2026-12-21 selling-fast "The 8:00 PM batch is sold out online."
npm run tickets -- 2026-12-21 clear                 # back to plain "on sale"
```

This edits `data/ticket-status.json` (you can also edit it on GitHub). Commit
and deploy; pages refresh as soon as the file changes. Sold-out nights swap the
ticket link for plan-B tours (Mehtab Bagh sunset, sunrise tours) from `planB`
in `lib/content.js`. To check: on the portal choose Agra → Taj Mahal Night View,
a date and a batch; **Ticket Availability** is the seats left in that batch.
Nights older than a week are dropped from the file automatically.

## Automatic reminders and checks (GitHub Actions)

- **Ticket sale-week reminder** (`.github/workflows/sale-week-reminder.yml`, daily):
  on the morning tickets go on sale for a viewing window, opens a GitHub issue
  listing the nights, the portal steps and a one-click link to edit
  `data/ticket-status.json`. The seat check itself is manual because the ASI
  portal blocks automated requests. Test with Actions → Run workflow and a date,
  or `npm run remind:sale-week -- --date 2027-01-13`.
- **Rules and Ramadan watch** (`.github/workflows/watch-rules.yml`, Mondays):
  compares the night-viewing section of tajmahal.gov.in/night-view.aspx with
  `data/rules-snapshot.txt` and opens an issue with the diff when it changes;
  checks the `RAMADAN` table against api.aladhan.com and opens an issue with the
  lines to add if a year is missing or the table runs out within 18 months.
  `npm run watch:rules` runs it locally without changing anything.

Make sure you watch the repo on GitHub (Watch → All activity, or at least
Issues) so the issues reach your email.

## Things to update over time

- **Ramadan dates** live in `RAMADAN` in `public/js/taj-engine.js` (expected
  dates with a day's margin, through early 2031). Adjust if the ASI announces
  a different suspension window.
- **Rules and prices** are in `lib/content.js`, sourced from
  [tajmahal.gov.in/night-view.aspx](https://tajmahal.gov.in/night-view.aspx).
  Recheck them a couple of times a year.
- The ASI occasionally shifts a month's nights by a day. The site says so and
  links to the official portal on every page.

## Files

- `public/js/taj-engine.js` — viewing-night rules, Ramadan table, batch scoring
- `public/js/moon-engine.js` — shared moon math (same file as BioBayCombo)
- `lib/render.js`, `lib/content.js` — pages and copy
- `public/js/calendar.js` — the interactive calendar and night details
- `scripts/send-full-moon-reminder.js` — the reminder email
