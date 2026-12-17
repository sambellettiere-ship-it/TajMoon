// New-moon reminder signups (same setup as PR Bio Bay Planner). Forwards the
// address to the email provider; nothing is stored on this server.
//
// Configure ONE of:
//   RESEND_API_KEY + RESEND_SEGMENT_ID   (key needs "Full access")
//       Optional RESEND_SEGMENT_IDS: JSON mapping a destination key to an extra
//       segment, e.g. {"florida":"seg_..","jamaica":"seg_..","holbox":"seg_.."}
//   SUBSCRIBE_WEBHOOK_URL                (any JSON POST endpoint: Zapier, Make…)
// With neither set, GET reports { enabled: false } and the forms stay hidden.
const express = require('express');

function provider() {
    if (process.env.RESEND_API_KEY && process.env.RESEND_SEGMENT_ID) return 'resend';
    if (process.env.SUBSCRIBE_WEBHOOK_URL) return 'webhook';
    return null;
}

function resend(path, body) {
    return fetch('https://api.resend.com' + path, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

async function addToResend(email, key) {
    let extra = {};
    try { extra = JSON.parse(process.env.RESEND_SEGMENT_IDS || '{}'); } catch (e) { console.error('RESEND_SEGMENT_IDS is not valid JSON'); }
    const segments = [...new Set([process.env.RESEND_SEGMENT_ID, extra[key]].filter(Boolean))];
    const created = await resend('/contacts', { email, unsubscribed: false, segments: segments.map(id => ({ id })) });
    if (created.ok) return;
    // Probably already a contact: add it to the segments instead (never re-subscribes).
    const first = `${created.status}: ${(await created.text()).slice(0, 200)}`;
    for (const id of segments) {
        const added = await resend(`/contacts/${encodeURIComponent(email)}/segments/${encodeURIComponent(id)}`);
        if (!added.ok) throw new Error(`Resend create failed (${first}); add to segment failed (${added.status})`);
    }
}

function createSignupRouter(keys) {
    const router = express.Router();
    const allowed = ['any'].concat(keys);
    const hits = new Map();

    router.get('/', (req, res) => res.json({ enabled: Boolean(provider()) }));

    router.post('/', express.json({ limit: '2kb' }), async (req, res) => {
        const body = req.body || {};
        if (body.website) return res.json({ ok: true }); // honeypot
        const email = String(body.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'invalid_email' });
        const p = provider();
        if (!p) return res.status(503).json({ error: 'signups_disabled' });

        const now = Date.now();
        const recent = (hits.get(req.ip) || []).filter(t => now - t < 3600 * 1000);
        recent.push(now);
        hits.set(req.ip, recent);
        if (hits.size > 5000) hits.clear();
        if (recent.length > 5) return res.status(429).json({ error: 'too_many_requests' });

        const key = allowed.includes(body.bay) ? body.bay : 'any';
        const placement = String(body.placement || 'unknown').slice(0, 40);
        try {
            if (p === 'resend') await addToResend(email, key);
            else {
                const r = await fetch(process.env.SUBSCRIBE_WEBHOOK_URL, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, bay: key, placement, subscribed_at: new Date().toISOString() })
                });
                if (!r.ok) throw new Error(`Webhook responded ${r.status}`);
            }
            res.json({ ok: true });
        } catch (err) {
            console.error('Signup failed:', err.message);
            res.status(502).json({ error: 'provider_error' });
        }
    });
    return router;
}

module.exports = { createSignupRouter };
