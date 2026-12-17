// Emails subscribers before each full moon's night viewing, timed so the
// email lands just before tickets go on sale (7 days ahead on the ASI portal).
// Runs daily from GitHub Actions; names each broadcast after its full moon so it
// never sends twice. Skips months with no open nights (Ramadan).
//
//   node scripts/send-full-moon-reminder.js               send if today is the day
//   node scripts/send-full-moon-reminder.js --dry-run     write an HTML preview, send nothing
//   node scripts/send-full-moon-reminder.js --test a@b.c  email a preview to one address
//
// Environment: RESEND_API_KEY, RESEND_FROM, RESEND_SEGMENT_ID, MAIL_POSTAL_ADDRESS, SITE_URL, SITE_NAME
const fs = require('fs');
const path = require('path');
const E = require('../public/js/moon-engine.js');
const T = require('../public/js/taj-engine.js');
const site = require('../lib/site');

const SEND_FROM_DAYS = 10, SEND_UNTIL_DAYS = 8, DAY = 86400000;
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const TEST_TO = args.includes('--test') ? args[args.indexOf('--test') + 1] : null;
const nice = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });

function build(w) {
    const open = w.nights.filter(n => n.status === 'open');
    const utm = `utm_source=resend&utm_medium=email&utm_campaign=full-moon-${w.fullMoonNight}`;
    const link = (p) => `${site.SITE_URL}${p}${p.includes('?') ? '&' : '?'}${utm}`;
    const address = process.env.MAIL_POSTAL_ADDRESS || '';
    const first = open[0].iso;
    const sale = E.addDaysIso(first, -7);
    const rows = w.nights.map(n => {
        const d = nice(n.iso, { weekday: 'long', month: 'short', day: 'numeric' });
        const right = n.status === 'open'
            ? (n.best.start <= 20 ? 'Any batch' : `Book ${T.hhmm(n.best.start)} or later`) + ` · tickets from ${nice(E.addDaysIso(n.iso, -7), { month: 'short', day: 'numeric' })}`
            : n.status === 'friday' ? 'Closed (Friday)' : 'No viewing (Ramadan)';
        return `<tr><td style="padding:10px 0;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#111827;${n.status !== 'open' ? 'opacity:.5;' : ''}"><strong>${d}</strong>${n.offset === 0 ? ' 🌕' : ''}</td><td align="right" style="padding:10px 0;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#4b5563;">${right}</td></tr>`;
    }).join('');
    const heading = 'Taj Mahal night viewing tickets open soon';
    const subject = `Taj Mahal by moonlight: ${nice(first, { month: 'short', day: 'numeric' })}–${nice(open[open.length - 1].iso, { month: 'short', day: 'numeric' })} tickets open ${nice(sale, { month: 'short', day: 'numeric' })}`;
    const preview = `Only 400 tickets per night. Sales start ${nice(sale, { weekday: 'long', month: 'short', day: 'numeric' })}.`;
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:#0b0f1e;">
<div style="display:none;max-height:0;overflow:hidden;">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0f1e;"><tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
    <tr><td style="padding:8px 4px 20px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#f5d48a;letter-spacing:1px;">🌕 ${site.SITE_NAME.toUpperCase()}</td></tr>
    <tr><td style="background:#ffffff;border-radius:16px;padding:28px 24px;font-family:Arial,Helvetica,sans-serif;color:#374151;">
      <h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;color:#111827;">${heading}</h1>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.55;">The full moon is <strong>${nice(w.fullMoonNight, { weekday: 'long', month: 'long', day: 'numeric' })}</strong>. Only 400 tickets are sold per night, starting 7 days ahead on <a href="https://asi.paygov.org.in/" style="color:#b45309;">asi.paygov.org.in</a>.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
      <a href="${link('/#calendar')}" style="display:block;text-align:center;background:#0b0f1e;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 16px;border-radius:12px;margin-top:22px;">Compare batches and check the weather &rarr;</a>
      <p style="margin:18px 0 0;font-size:15px;line-height:1.5;">Staying in Agra? <a href="${link('/#tours')}" style="color:#b45309;font-weight:bold;">Sunrise tours and stays near the Taj</a></p>
    </td></tr>
    <tr><td style="padding:18px 8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#9ca3af;text-align:center;">
      You're getting this because you asked ${site.SITE_NAME} for full-moon reminders. Not affiliated with the ASI; check the official portal before you travel.<br>${address ? address + '<br>' : ''}<a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#9ca3af;">Unsubscribe</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
    const text = [heading, '', `Full moon: ${w.fullMoonNight}. Tickets open 7 days before each night on https://asi.paygov.org.in/`, '',
        ...w.nights.map(n => `${n.iso}: ${n.status === 'open' ? (n.best.start <= 20 ? 'any batch' : 'book ' + T.hhmm(n.best.start) + ' or later') : n.status}`), '',
        `Calendar: ${link('/#calendar')}`, '', address, 'Unsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}'].join('\n');
    return { name: `full-moon-${w.fullMoonNight}`, subject, previewText: preview, html, text, first };
}

async function api(method, p, body) {
    const r = await fetch('https://api.resend.com' + p, {
        method, headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Resend ${method} ${p} → ${r.status}: ${JSON.stringify(data).slice(0, 300)}`);
    return data;
}

async function sentNames() {
    const names = new Set();
    let after;
    for (let page = 0; page < 10; page++) {
        const res = await api('GET', `/broadcasts?limit=100${after ? `&after=${after}` : ''}`);
        (res.data || []).forEach(b => names.add(b.name));
        if (!res.has_more || !(res.data || []).length) break;
        after = res.data[res.data.length - 1].id;
    }
    return names;
}

function need(names) {
    const missing = names.filter(n => !process.env[n]);
    if (missing.length) { console.error(`Missing settings: ${missing.join(', ')}`); process.exit(1); }
}

(async () => {
    const now = new Date();
    const today = E.isoIn(now, T.TAJ.tz);
    const w = T.windows(now, 3).find(x => x.nights.some(n => n.status === 'open' && n.iso >= today));
    const e = build(w);
    const daysUntil = Math.round((new Date(e.first + 'T12:00:00Z') - new Date(today + 'T12:00:00Z')) / DAY);
    console.log(`Next open viewing window: full moon ${w.fullMoonNight}, first open night ${e.first} (${daysUntil} days away)`);

    if (DRY_RUN) {
        const dir = path.join(process.cwd(), 'email-preview');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${e.name}.html`), e.html);
        console.log(`${e.subject}\n  → ${path.join(dir, e.name + '.html')}`);
        return;
    }
    if (TEST_TO) {
        need(['RESEND_API_KEY', 'RESEND_FROM']);
        await api('POST', '/emails', { from: process.env.RESEND_FROM, to: [TEST_TO], subject: `[TEST] ${e.subject}`, html: e.html, text: e.text });
        console.log(`Sent test to ${TEST_TO}`);
        return;
    }
    if (daysUntil > SEND_FROM_DAYS || daysUntil < SEND_UNTIL_DAYS) {
        console.log(`Not a send day (emails go out ${SEND_FROM_DAYS}–${SEND_UNTIL_DAYS} days before the first open night).`);
        return;
    }
    need(['RESEND_API_KEY', 'RESEND_FROM', 'RESEND_SEGMENT_ID', 'MAIL_POSTAL_ADDRESS']);
    if ((await sentNames()).has(e.name)) { console.log(`${e.name} already sent. Skipping.`); return; }
    const res = await api('POST', '/broadcasts', {
        name: e.name, segment_id: process.env.RESEND_SEGMENT_ID, from: process.env.RESEND_FROM,
        subject: e.subject, preview_text: e.previewText, html: e.html, text: e.text, send: true
    });
    console.log(`Sent broadcast ${e.name} (${res.id})`);
})().catch(err => { console.error(err.message); process.exit(1); });
