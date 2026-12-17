// Ticket status for each viewing night, kept by hand in data/ticket-status.json.
// The ASI portal blocks automated checks, so check it in a browser during sale
// week and record what you see with `npm run tickets`.
//
// status: "selling-fast" | "sold-out"   (omit a night when tickets are just on sale)
// checked: the date you looked (YYYY-MM-DD), shown on the site as "Checked Dec 18"
// note: optional, e.g. "Only the 11:30 PM batch has seats left."
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'ticket-status.json');
const STATUSES = ['selling-fast', 'sold-out'];
let memo = { mtime: 0, data: { nights: {} } };

function load() {
    try {
        const { mtimeMs } = fs.statSync(FILE);
        if (mtimeMs !== memo.mtime) {
            const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
            memo = { mtime: mtimeMs, data: { nights: data.nights || {} } };
        }
    } catch (e) {
        if (e.code !== 'ENOENT') console.error('ticket-status.json:', e.message);
    }
    return memo.data;
}

// Statuses for nights from `todayIso` on; past nights are dropped.
function upcoming(todayIso) {
    const out = {};
    for (const [iso, v] of Object.entries(load().nights)) {
        if (iso >= todayIso && v && STATUSES.includes(v.status)) out[iso] = { status: v.status, checked: v.checked || '', note: v.note || '' };
    }
    return out;
}

// Changes whenever the file does, so cached pages refresh straight away.
const version = () => { load(); return memo.mtime; };

module.exports = { FILE, STATUSES, upcoming, version };
