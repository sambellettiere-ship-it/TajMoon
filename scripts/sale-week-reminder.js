#!/usr/bin/env node
// On the morning tickets go on sale for a viewing window (7 days before its
// first open night, India time), opens a GitHub issue reminding you to check
// seats on the ASI portal and record what you see in data/ticket-status.json.
// The ASI portal blocks automated requests, so the check itself stays manual.
//
//   node scripts/sale-week-reminder.js                    run for today
//   node scripts/sale-week-reminder.js --date 2026-12-14  pretend it's that day (IST)
const E = require('../public/js/moon-engine.js');
const T = require('../public/js/taj-engine.js');
const site = require('../lib/site');
const { openIssueOnce } = require('./lib/github-issue');

const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : null; };
const today = arg('--date') || E.isoIn(new Date(), T.TAJ.tz);
const nice = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });

function dueWindow() {
    const from = new Date(today + 'T00:00:00Z');
    for (const w of T.windows(new Date(from.getTime() - 10 * 864e5), 4)) {
        const open = w.nights.filter(n => n.status === 'open');
        if (open.length && E.addDaysIso(open[0].iso, -7) === today) return { w, open };
    }
    return null;
}

async function main() {
    const due = dueWindow();
    if (!due) { console.log(`${today}: no ticket sale starts today.`); return; }
    const { open } = due;
    const first = open[0].iso, last = open[open.length - 1].iso;
    const range = first === last ? nice(first, { month: 'short', day: 'numeric' })
        : `${nice(first, { month: 'short', day: 'numeric' })}–${nice(last, first.slice(5, 7) === last.slice(5, 7) ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`;
    const repo = process.env.GITHUB_REPOSITORY || 'sambellettiere-ship-it/tajmoon';
    const owner = repo.split('/')[0];

    const rows = open.map(n => `| ${nice(n.iso, { weekday: 'short', month: 'short', day: 'numeric' })}${n.offset === 0 ? ' (full moon)' : ''} | ${nice(E.addDaysIso(n.iso, -7), { weekday: 'short', month: 'short', day: 'numeric' })} | ${n.best.start <= 20 ? 'any' : 'from ' + T.hhmm(n.best.start)} |`).join('\n');
    const example = JSON.stringify({ nights: Object.fromEntries(open.slice(0, 2).map((n, i) => [n.iso, i === 0
        ? { status: 'sold-out', checked: today }
        : { status: 'selling-fast', checked: today, note: 'The 8:00 PM batch is sold out online.' }])) }, null, 2);

    const body = `@${owner} tickets for the ${range} night viewings go on sale on the ASI portal from today. Each night opens 7 days before it:

| Night | Online sale opens | Best batch |
| --- | --- | --- |
${rows}

**Check seats (2 minutes)**
1. Open https://asi.paygov.org.in/asi-webapp/#/ticketbooking
2. Choose **Agra** → **Taj Mahal Night View**, then a date and a visit time.
3. **Ticket Availability** is the seats left in that batch. 0 means it's sold out online.

**Record what you see** (the site shows it on the calendar, the hero and the dates list)
- Easiest: [edit data/ticket-status.json on GitHub](https://github.com/${repo}/edit/main/data/ticket-status.json) and commit. Railway redeploys by itself.
- Or locally: \`npm run tickets -- ${first} sold-out\` / \`npm run tickets -- ${first} selling-fast "note"\`, then commit and push.

Statuses are \`selling-fast\` or \`sold-out\`. Leave a night out if seats are easy to get. Example:

\`\`\`json
${example}
\`\`\`

Worth a second look a day or two before ${nice(first, { month: 'short', day: 'numeric' })}. Close this issue when you're done.

_Opened automatically by the sale-week reminder workflow for ${site.SITE_URL.replace(/^https?:\/\//, '')}._`;

    await openIssueOnce(`Taj tickets on sale: ${range} viewing nights`, body);
}

main().catch(e => { console.error(e); process.exit(1); });
