# Taj Moon Planner (TajMoon)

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

1. **Buy a domain** and set `SITE_URL` / `SITE_NAME` (defaults are placeholders).
2. **New GA4 property** → `GA_MEASUREMENT_ID`. Mark `affiliate_click` and
   `newsletter_signup` as key events.
3. **Search Console**: add the site, submit `/sitemap.xml`.
4. **Email (optional)**: host variables `RESEND_API_KEY`, `RESEND_SEGMENT_ID`;
   GitHub secrets `RESEND_API_KEY`, `RESEND_FROM`, `RESEND_SEGMENT_ID`,
   `MAIL_POSTAL_ADDRESS`; repository variables `SITE_URL`, `SITE_NAME`.
   Preview with `npm run email:preview`.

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
