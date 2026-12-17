#!/usr/bin/env node
// Weekly check that the site's night-viewing rules and Ramadan dates are still right.
//
// 1. Rules: fetches the official page (tajmahal.gov.in/night-view.aspx), keeps the
//    part about night viewing, and compares it with data/rules-snapshot.txt. On a
//    change it saves the new text and opens an issue showing what changed, so you
//    can update lib/content.js. The first run just saves the snapshot.
// 2. Ramadan: asks a Hijri calendar service (api.aladhan.com) when each upcoming
//    Ramadan starts and ends, and checks the RAMADAN table in public/js/taj-engine.js
//    covers it. Opens an issue with the lines to add if one is missing or off, or
//    if the table runs out within 18 months.
//
//   node scripts/watch-rules.js            run both checks
//   node scripts/watch-rules.js --dry-run  print, change nothing
const fs = require('fs');
const path = require('path');
const { openIssueOnce } = require('./lib/github-issue');

const DRY = process.argv.includes('--dry-run');
const RULES_URL = 'https://tajmahal.gov.in/night-view.aspx';
const SNAPSHOT = path.join(__dirname, '..', 'data', 'rules-snapshot.txt');
const ENGINE = path.join(__dirname, '..', 'public', 'js', 'taj-engine.js');
const UA = 'TajNightViewingPlanner-monitor/1.0 (+https://www.tajmahalnightviewing.com; weekly check)';
const DAY = 864e5;

const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const dmyToIso = (dmy) => { const [d, m, y] = dmy.split('-'); return `${y}-${m}-${d}`; };
const todayIso = () => new Date().toISOString().slice(0, 10);

// ---------- 1. Rules page ----------

function htmlToText(html) {
    return html
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&lsquo;/g, "'")
        .replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&ndash;|&mdash;/g, '-').replace(/&#\d+;/g, ' ')
        .split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

// The night-viewing rules: from "Night viewing of Taj Mahal is available" to the
// "closed on every Friday & in the month of Ramzan" line.
function rulesSection(text) {
    const start = text.search(/Night viewing of (the )?Taj Mahal is available/i);
    const endMatch = /month of Ramzan\.?/i.exec(text.slice(Math.max(start, 0)));
    if (start < 0 || !endMatch) return null;
    return text.slice(start, start + endMatch.index + endMatch[0].length).trim();
}

function lineDiff(a, b) {
    const A = a.split('\n'), B = b.split('\n');
    const removed = A.filter(l => !B.includes(l)), added = B.filter(l => !A.includes(l));
    return [...removed.map(l => '- ' + l), ...added.map(l => '+ ' + l)].join('\n');
}

async function checkRules() {
    let html;
    try {
        const res = await fetch(RULES_URL, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        html = await res.text();
    } catch (e) {
        console.warn(`::warning::Could not fetch ${RULES_URL} (${e.message}). Skipping the rules check this week.`);
        return;
    }
    const section = rulesSection(htmlToText(html));
    if (!section) {
        await openIssueOnce('Taj rules page changed layout: check night-viewing rules by hand',
            `The weekly check couldn't find the night-viewing rules on ${RULES_URL} (from "Night viewing of Taj Mahal is available" to "month of Ramzan"). The page may have been redesigned or the rules reworded.\n\nPlease read the page and compare it with \`rules\` in \`lib/content.js\`. If the rules moved, update \`rulesSection()\` in \`scripts/watch-rules.js\`.`);
        return;
    }
    const old = fs.existsSync(SNAPSHOT) ? fs.readFileSync(SNAPSHOT, 'utf8').trim() : null;
    if (old === null) {
        if (!DRY) fs.writeFileSync(SNAPSHOT, section + '\n');
        console.log('Saved the first rules snapshot.');
        return;
    }
    if (old === section) { console.log('Rules page unchanged.'); return; }
    if (!DRY) fs.writeFileSync(SNAPSHOT, section + '\n');
    await openIssueOnce(`Taj night-viewing rules changed on tajmahal.gov.in (${todayIso()})`,
        `The official night-viewing page changed. Check whether the site needs updating: \`rules\` and \`faq\` in \`lib/content.js\` (dates, hours, batches, prices, closures), and the batch times in \`public/js/taj-engine.js\` if the hours changed.\n\nSource: ${RULES_URL}\n\n**What changed** (lines removed with -, added with +):\n\n\`\`\`diff\n${lineDiff(old, section)}\n\`\`\`\n\n<details><summary>Full new text</summary>\n\n\`\`\`\n${section}\n\`\`\`\n</details>\n\nThe new text is saved in \`data/rules-snapshot.txt\`, so this won't be reported again.`);
}

// ---------- 2. Ramadan table ----------

function ramadanTable() {
    const src = fs.readFileSync(ENGINE, 'utf8');
    const block = /var RAMADAN = \[([\s\S]*?)\];/.exec(src);
    if (!block) throw new Error('RAMADAN table not found in taj-engine.js');
    return [...block[1].matchAll(/\['(\d{4}-\d{2}-\d{2})',\s*'(\d{4}-\d{2}-\d{2})'\]/g)].map(m => [m[1], m[2]]);
}

async function aladhan(pathname) {
    const res = await fetch('https://api.aladhan.com/v1/' + pathname, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`aladhan ${pathname}: HTTP ${res.status}`);
    const json = await res.json();
    if (json.code !== 200) throw new Error(`aladhan ${pathname}: ${json.status}`);
    return json.data;
}

async function checkRamadan() {
    const table = ramadanTable();
    const today = todayIso();
    let hijriYear;
    try {
        const [y, m, d] = today.split('-');
        hijriYear = +(await aladhan(`gToH/${d}-${m}-${y}`)).hijri.year;
    } catch (e) {
        console.warn(`::warning::Hijri calendar service unavailable (${e.message}). Skipping the Ramadan check this week.`);
        return;
    }

    const problems = [], suggested = [];
    for (let h = hijriYear; h <= hijriYear + 3; h++) {
        let first, eid;
        try {
            first = dmyToIso((await aladhan(`hToG/01-09-${h}`)).gregorian.date);
            eid = dmyToIso((await aladhan(`hToG/01-10-${h}`)).gregorian.date);
        } catch (e) {
            console.warn(`::warning::Couldn't look up Ramadan ${h} AH (${e.message}).`);
            continue;
        }
        if (eid < today) continue; // already over
        const want = [addDays(first, -1), addDays(eid, 1)]; // same one-day margin as the table
        suggested.push(`        ['${want[0]}', '${want[1]}'],   // Ramadan ${h} AH: ${first} to ${addDays(eid, -1)}`);
        const hit = table.find(([s, e]) => s <= addDays(first, 1) && e >= addDays(eid, -1));
        if (!hit) {
            const near = table.find(([s]) => Math.abs(Date.parse(s) - Date.parse(first)) < 20 * DAY);
            problems.push(near
                ? `Ramadan ${h} AH runs ${first} to ${addDays(eid, -1)} (Eid ${eid}), but the table has ['${near[0]}', '${near[1]}'], which doesn't cover it.`
                : `Ramadan ${h} AH (${first} to ${addDays(eid, -1)}) is missing from the table.`);
        }
    }
    const lastEnd = table.length ? table[table.length - 1][1] : '0000-00-00';
    if (lastEnd < addDays(today, 548)) problems.push(`The table ends on ${lastEnd}, less than 18 months away. Add the next few years.`);

    if (!problems.length) { console.log('Ramadan table covers the coming years.'); return; }
    await openIssueOnce('Ramadan dates need updating in taj-engine.js',
        `The weekly check found a problem with the \`RAMADAN\` table in \`public/js/taj-engine.js\` (nights inside it show as "No viewing, Ramadan"):\n\n${problems.map(p => '- ' + p).join('\n')}\n\nExpected dates from api.aladhan.com (calculated; the real start depends on the moon sighting, so ±1 day is normal). Lines in the table's format, with its one-day margin either side:\n\n\`\`\`js\n${suggested.join('\n')}\n\`\`\`\n\nThe ASI announces the actual suspension each year; if it differs, go by the ASI.`);
}

(async () => {
    await checkRules();
    await checkRamadan();
})().catch(e => { console.error(e); process.exit(1); });
