#!/usr/bin/env node
// Record what the ASI portal shows for a viewing night.
//
//   npm run tickets                                  list upcoming statuses
//   npm run tickets -- 2026-12-21 sold-out           mark a night sold out (checked today)
//   npm run tickets -- 2026-12-22 selling-fast "Only late batches left"
//   npm run tickets -- 2026-12-21 clear              remove a night's status
//
// Then commit data/ticket-status.json and deploy (or edit the file on GitHub).
const fs = require('fs');
const { FILE, STATUSES } = require('../lib/tickets');

const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { nights: {} }; } };
const [iso, status, ...noteParts] = process.argv.slice(2);
const data = read();
data.nights = data.nights || {};

if (!iso) {
    const rows = Object.entries(data.nights).sort();
    if (!rows.length) console.log('No ticket statuses recorded.');
    rows.forEach(([k, v]) => console.log(`${k}  ${v.status.padEnd(12)} checked ${v.checked || '?'}${v.note ? '  ' + v.note : ''}`));
    process.exit(0);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !(STATUSES.includes(status) || status === 'clear')) {
    console.error(`Usage: npm run tickets -- YYYY-MM-DD <${STATUSES.join('|')}|clear> ["note"]`);
    process.exit(1);
}
if (status === 'clear') delete data.nights[iso];
else {
    const checked = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    data.nights[iso] = { status, checked, ...(noteParts.length ? { note: noteParts.join(' ') } : {}) };
}
// Drop nights more than a week old so the file stays short.
const cutoff = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
for (const k of Object.keys(data.nights)) if (k < cutoff) delete data.nights[k];
data.nights = Object.fromEntries(Object.entries(data.nights).sort());
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log(status === 'clear' ? `Cleared ${iso}.` : `${iso} marked ${status}.`);
