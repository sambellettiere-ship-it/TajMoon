// HTML for every page, rendered on the server.
const site = require('./site');
const content = require('./content');
const E = require('../public/js/moon-engine.js');
const T = require('../public/js/taj-engine.js');

const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const fmtIso = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const STATUS = { friday: 'Closed (Friday)', ramadan: 'No viewing (Ramadan)' };

function viatorSearch(text) {
    return 'https://www.viator.com/searchResults/all?text=' + encodeURIComponent(text) +
        '&pid=' + site.VIATOR_PID + '&mcid=' + site.VIATOR_MCID + '&medium=link';
}
function vrbo(where) {
    const url = 'https://www.vrbo.com/search?destination=' + encodeURIComponent(where);
    return 'https://prf.hn/click/camref:' + site.VRBO_CAMREF + '/destination:' + encodeURIComponent(url);
}
const aff = (href, partner, item, cls, text) =>
    `<a href="${esc(href)}" target="_blank" rel="sponsored noopener" data-aff="${esc(partner)}" data-aff-item="${esc(item)}" class="${cls}">${text}</a>`;

function layout({ title, description, path, jsonLd = [], body, calendar }) {
    const canonical = site.SITE_URL + path;
    const ga = site.GA_ID ? `
    <script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.GA_ID)}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(site.GA_ID)}');</script>` : '';
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0b0f1e">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <link rel="canonical" href="${esc(canonical)}">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:site_name" content="${esc(site.SITE_NAME)}">
    <meta name="twitter:card" content="summary">
    <link rel="stylesheet" href="/css/site.css">
    ${jsonLd.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n    ')}${ga}
</head>
<body>
    <header class="site-header">
        <a class="brand" href="/"><span class="brand-moon"></span>${esc(site.SITE_NAME)}</a>
        <nav><a href="/#calendar">Calendar</a><a href="/taj-mahal-night-viewing-dates">Night viewing dates</a><a href="/#tours">Tours</a></nav>
    </header>
    <main>
${body}
    </main>
    <footer class="site-footer">
        <div class="wrap">
            <p class="footer-links"><a href="/">Calendar</a> · <a href="/taj-mahal-night-viewing-dates">Night viewing dates</a>${site.SISTER_SITES.map(s => ` · <a href="${esc(s.url)}">${esc(s.label)}</a>`).join('')}</p>
            <p class="small">An independent planner, not affiliated with the Archaeological Survey of India (ASI). Night viewing dates follow the ASI's published rule, but the ASI confirms each month and can change or cancel nights: always check <a href="https://asi.paygov.org.in/" rel="nofollow">the official booking portal</a>. Some links are affiliate links (Viator, Vrbo); we may earn a commission at no extra cost to you.</p>
            <p class="small">© ${new Date().getFullYear()} ${esc(site.SITE_NAME)}</p>
        </div>
    </footer>
    <script defer src="/vendor/suncalc.js"></script>
    <script defer src="/js/moon-engine.js"></script>
    <script defer src="/js/taj-engine.js"></script>
    <script defer src="/js/affiliate.js"></script>
    <script defer src="/js/signup.js"></script>
    ${calendar ? '<script defer src="/js/calendar.js"></script>' : ''}
</body>
</html>`;
}

// One row per full moon: its five nights with status and the batch to book.
function datesTable(windows) {
    const rows = windows.map(w => {
        const cells = w.nights.map(n => {
            const d = fmtIso(n.iso, { weekday: 'short', month: 'short', day: 'numeric' });
            if (n.status !== 'open') return `<li class="night ${n.status}"><time datetime="${n.iso}">${esc(d)}</time><span>${STATUS[n.status]}</span></li>`;
            return `<li class="night lvl-${n.level}"><time datetime="${n.iso}">${esc(d)}</time><span>${n.offset === 0 ? 'Full moon · ' : ''}${n.best.start <= 20 ? 'any batch' : 'book ' + esc(T.hhmm(n.best.start)) + ' or later'}</span></li>`;
        }).join('');
        const open = w.nights.filter(n => n.status === 'open').length;
        return `<tr><th scope="row">${esc(fmtIso(w.fullMoonNight, { month: 'long', year: 'numeric' }))}<span class="small muted">${open ? open + ' viewing night' + (open > 1 ? 's' : '') : 'No night viewing'}</span></th><td><ul class="nights">${cells}</ul></td></tr>`;
    }).join('');
    return `<div class="table-wrap"><table class="dates"><thead><tr><th>Month</th><th>Night viewing nights (IST) and the best batch to book</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function nextOpen(now) {
    for (const w of T.windows(now, 4)) {
        const open = w.nights.filter(n => n.status === 'open' && n.iso >= E.isoIn(now, T.TAJ.tz));
        if (open.length) return { w, open };
    }
    return null;
}

function tours() {
    const cards = content.tours.map(t => `
        <article class="tour-card"><h3>${esc(t.label)}</h3>${t.note ? `<p class="muted">${esc(t.note)}</p>` : ''}${aff(viatorSearch(t.text), 'viator', t.text, 'btn', 'See tours')}</article>`).join('');
    const adds = content.addOns.map(a => `<li>${aff(viatorSearch(a.text), 'viator', a.text, '', esc(a.label))}${a.note ? `<span class="muted"> — ${esc(a.note)}</span>` : ''}</li>`).join('');
    const stays = content.stays.map(s => `<li>${aff(vrbo(s.where), 'vrbo', s.where, '', esc(s.label))}</li>`).join('');
    return `
        <section id="tours" class="section">
            <h2>Tours and stays for your Taj night</h2>
            <p class="muted">Night viewing tickets come only from the ASI, but you'll want to be in Agra the evening of your batch. Most travelers pair it with a sunrise visit the next morning.</p>
            <div class="tour-grid">${cards}</div>
            <div class="two-col">
                <div class="panel"><h3>More around Agra</h3><ul class="link-list">${adds}</ul></div>
                <div class="panel"><h3>Where to stay</h3><ul class="link-list">${stays}</ul><p class="small muted">Stay within walking or a short ride of the East Gate (Shilpgram), where night visitors check in.</p></div>
            </div>
        </section>`;
}

const faqBlock = (items) => `<div class="faq">${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const faqLd = (items) => ({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
});

function homePage(now = new Date()) {
    const nx = nextOpen(now);
    const nextLine = nx
        ? `🌕 Next night viewing: <strong>${nx.open.map(n => esc(fmtIso(n.iso, { month: 'short', day: 'numeric' }))).join(', ')}</strong> (full moon ${esc(fmtIso(nx.w.fullMoonNight, { weekday: 'short', month: 'short', day: 'numeric' }))}).`
        : '';
    const body = `
    <section class="hero">
        <div class="wrap">
            <p class="eyebrow">Agra, India · full moon night viewing</p>
            <h1>Taj Mahal Full Moon Night Viewing Calendar</h1>
            <p class="lead">The Taj Mahal opens at night on just five nights around each full moon, for 400 people a night. See which nights are open, which are lost to Fridays and Ramadan, and which 30-minute batch has the moon highest over the marble.</p>
            ${nextLine ? `<p class="hero-moon">${nextLine}</p>` : ''}
            <div class="hero-cta"><a class="btn" href="#calendar">Open the calendar</a><a class="btn ghost" href="/taj-mahal-night-viewing-dates">All 2027 dates</a></div>
        </div>
    </section>
    <div class="wrap">
        <section id="calendar" class="panel planner" data-taj>
            <div class="planner-head">
                <div>
                    <h2>Night viewing calendar</h2>
                    <p class="muted">Dates in India time (IST). Tap a viewing night to compare all 8 batches.</p>
                </div>
                <div class="month-nav">
                    <button type="button" data-prev aria-label="Previous month">‹</button>
                    <span data-month-label></span>
                    <button type="button" data-next aria-label="Next month">›</button>
                </div>
            </div>
            <div class="cal-grid" data-grid aria-live="polite"></div>
            <ul class="legend">
                <li><span class="sw lvl-best"></span>Night viewing, moon high from 8 PM</li>
                <li><span class="sw lvl-good"></span>Night viewing, book a later batch</li>
                <li><span class="sw closed"></span>Closed Friday</li>
                <li><span class="sw ramadan"></span>No viewing (Ramadan)</li>
                <li><span class="sw plain"></span>Day visits only</li>
            </ul>
            <p class="small muted">The time on a viewing night is when the moon gets high enough to light the Taj well. Weather icons cover the next 16 days.</p>
        </section>

        <section class="section two-col">
            <div class="panel">
                <h2>How night viewing works</h2>
                <dl class="facts">${content.rules.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
                <p class="small muted">Source: <a href="https://tajmahal.gov.in/night-view.aspx">tajmahal.gov.in</a>.</p>
            </div>
            <div class="panel">
                <h2>Pick the right night and batch</h2>
                <ol class="steps">
                    <li><strong>Nights before the full moon</strong> have the moon already high at 8 PM: every batch is good.</li>
                    <li><strong>The full moon night</strong> is brightest, but the moon is still climbing in the first batch.</li>
                    <li><strong>Nights after the full moon</strong> have a later moonrise. Book a later batch, or the moon may be just above the trees.</li>
                    <li><strong>Avoid Fridays and Ramadan</strong>: there's no viewing at all. The calendar greys these out.</li>
                    <li><strong>Book the day sales open</strong>, 7 days ahead. Only 400 tickets are sold per night.</li>
                </ol>
            </div>
        </section>

        ${tours()}

        <section data-signup data-signup-placement="home" data-signup-options="[]" class="section" hidden></section>

        <section class="section">
            <h2>Upcoming night viewing dates</h2>
            ${datesTable(T.windows(now, 6))}
            <p><a href="/taj-mahal-night-viewing-dates">See the full 12-month list →</a></p>
        </section>

        <section class="section"><h2>Taj Mahal night viewing FAQ</h2>${faqBlock(content.faq)}</section>
    </div>
    <dialog id="day-modal" class="modal"><form method="dialog"><button class="modal-close" aria-label="Close">×</button></form><div data-modal-body></div></dialog>`;
    return layout({
        title: 'Taj Mahal Night Viewing Calendar: Full Moon Dates, Batches & Tickets',
        description: 'Which nights the Taj Mahal is open under the full moon, which batch has the best moonlight, Friday and Ramadan closures, ticket rules and weather. Updated for 2027.',
        path: '/', body, calendar: true,
        jsonLd: [faqLd(content.faq), {
            '@context': 'https://schema.org', '@type': 'TouristAttraction', name: 'Taj Mahal night viewing',
            geo: { '@type': 'GeoCoordinates', latitude: T.TAJ.lat, longitude: T.TAJ.lon }
        }]
    });
}

function datesPage(now = new Date()) {
    const ws = T.windows(now, 13);
    const years = [...new Set(ws.map(w => w.fullMoonNight.slice(0, 4)))].join('–');
    const body = `
    <section class="hero"><div class="wrap">
        <p class="eyebrow">Full moon calendar · India time (IST)</p>
        <h1>Taj Mahal Night Viewing Dates ${esc(years)}</h1>
        <p class="lead">Every full moon's viewing nights for the next year, with Friday and Ramadan closures removed and the best 30-minute batch for each night. Tickets open on the ASI portal 7 days before each date.</p>
    </div></section>
    <div class="wrap">
        <section class="section">${datesTable(ws)}
            <p class="small muted">Full moon times are calculated astronomically; the ASI sets the official nights and has occasionally shifted them by a day. Ramadan dates are expected dates and depend on the moon sighting.</p>
        </section>
        ${tours()}
        <section class="section"><p><a class="btn" href="/#calendar">Open the interactive calendar</a></p></section>
    </div>`;
    return layout({
        title: `Taj Mahal Night Viewing Dates ${years} (Full Moon Calendar)`,
        description: `All Taj Mahal full moon night viewing dates for ${years}, with Friday and Ramadan closures and the best batch time for each night.`,
        path: '/taj-mahal-night-viewing-dates', body
    });
}

function notFoundPage() {
    return layout({ title: 'Page not found', description: 'Page not found.', path: '/404', body: '<section class="hero"><div class="wrap"><h1>Page not found</h1><p class="lead"><a href="/">Back to the calendar</a></p></div></section>' });
}

module.exports = { homePage, datesPage, notFoundPage };
