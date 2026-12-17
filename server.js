require('dotenv').config();
const express = require('express');
const path = require('path');
const site = require('./lib/site');
const render = require('./lib/render');
const T = require('./public/js/taj-engine.js');
const { createSignupRouter } = require('./lib/signup');

const app = express();
const PORT = process.env.PORT || 3000;
app.set('trust proxy', true);

const CANONICAL_HOST = new URL(site.SITE_URL).host;
const BARE_HOST = CANONICAL_HOST.replace(/^www\./, '');

app.use((req, res, next) => {
    const host = (req.headers.host || '').toLowerCase().split(':')[0];
    const target = site.REDIRECT_DOMAINS[host];
    if (target) return res.redirect(301, site.SITE_URL + target);
    const proto = req.headers['x-forwarded-proto'] || 'https';
    if ((host === BARE_HOST || host === CANONICAL_HOST) && (host !== CANONICAL_HOST || proto !== 'https')) {
        return res.redirect(301, site.SITE_URL + req.originalUrl);
    }
    next();
});

const tickets = require('./lib/tickets');
const cache = new Map();
function cached(key, fn) {
    const hit = cache.get(key);
    const v = tickets.version();
    if (hit && hit.v === v && Date.now() - hit.t < 3600 * 1000) return hit.html;
    const html = fn();
    cache.set(key, { t: Date.now(), v, html });
    return html;
}

app.get('/', (req, res) => res.type('html').send(cached('home', () => render.homePage())));
app.get('/taj-mahal-night-viewing-dates', (req, res) => res.type('html').send(cached('dates', () => render.datesPage())));
app.get(/^\/taj-mahal-night-viewing-[a-z]+-\d{4}$/, (req, res, next) => {
    const p = render.parseMonthPath(req.path);
    if (!p || !render.monthRange().some(r => r.y === p.y && r.m === p.m)) return next();
    res.type('html').send(cached(req.path, () => render.monthPage(p.y, p.m)));
});

app.get('/sitemap.xml', (req, res) => {
    const lastmod = new Date().toISOString().slice(0, 10);
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site.SITE_URL}/</loc><lastmod>${lastmod}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>
  <url><loc>${site.SITE_URL}/taj-mahal-night-viewing-dates</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
${render.monthRange(new Date(), 0, 11).map(r => `  <url><loc>${site.SITE_URL}${render.monthPath(r.y, r.m)}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`).join('\n')}
</urlset>`);
});

app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.SITE_URL}/sitemap.xml\n`);
});

app.get('/vendor/suncalc.js', (req, res) => {
    res.set('Cache-Control', 'public, max-age=604800');
    res.sendFile(require.resolve('suncalc/suncalc.js'));
});

// 16-day hourly forecast for Agra (Open-Meteo, free, no key). Visibility
// matters here: winter fog around Agra can hide the Taj completely.
let weather = null;
app.get('/api/weather', async (req, res) => {
    if (weather && Date.now() - weather.t < 30 * 60 * 1000) return res.json(weather.data);
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${T.TAJ.lat}&longitude=${T.TAJ.lon}` +
            '&hourly=temperature_2m,precipitation_probability,cloud_cover,visibility,weather_code' +
            `&timezone=${encodeURIComponent(T.TAJ.tz)}&forecast_days=16`;
        const r = await fetch(url);
        const data = await r.json();
        if (!r.ok) throw new Error(data.reason || r.status);
        weather = { t: Date.now(), data };
        res.json(data);
    } catch (err) {
        console.error('Weather fetch failed:', err.message);
        res.status(502).json({ error: 'weather_unavailable' });
    }
});

app.use('/api/subscribe', createSignupRouter([]));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.use((req, res) => res.status(404).type('html').send(render.notFoundPage()));

if (require.main === module) app.listen(PORT, () => console.log(`${site.SITE_NAME} running on port ${PORT}`));
module.exports = app;
