// HTML for every page, rendered on the server.
const site = require('./site');
// Version tag for CSS/JS so browsers fetch new files after each deploy.
const ASSET_V = (process.env.RAILWAY_GIT_COMMIT_SHA || '').slice(0, 8) || Date.now().toString(36);
const content = require('./content');
const { tajSvg } = require('./scene');
const tickets = require('./tickets');
const E = require('../public/js/moon-engine.js');
const T = require('../public/js/taj-engine.js');

const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const fmtIso = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const STATUS = { friday: 'Closed, Friday', ramadan: 'No viewing, Ramadan' };
const PORTAL = 'https://asi.paygov.org.in/asi-webapp/#/ticketbooking';
const SALE = { 'selling-fast': 'Selling fast', 'sold-out': 'Sold out online' };
const todayIst = () => E.isoIn(new Date(), T.TAJ.tz);

function viatorSearch(text) {
    return 'https://www.viator.com/searchResults/all?text=' + encodeURIComponent(text) +
        '&pid=' + site.VIATOR_PID + '&mcid=' + site.VIATOR_MCID + '&medium=link';
}
function gyg(url) {
    return url + (url.includes('?') ? '&' : '?') + 'partner_id=' + site.GYG_PID + '&utm_medium=online_publisher&cmp=' + site.GYG_CMP;
}
function vrbo(where) {
    const url = 'https://www.vrbo.com/search?destination=' + encodeURIComponent(where);
    return 'https://prf.hn/click/camref:' + site.VRBO_CAMREF + '/destination:' + encodeURIComponent(url);
}
const aff = (href, partner, item, cls, text) =>
    `<a href="${esc(href)}" target="_blank" rel="sponsored noopener" data-aff="${esc(partner)}" data-aff-item="${esc(item)}" class="${cls}">${text}</a>`;

function layout({ title, description, path, jsonLd = [], body, scripts = [] }) {
    const canonical = site.SITE_URL + path;
    // track(name, params) pushes a GTM custom event ({ event: name, ...params })
    // and also sends it to a direct GA4 tag if one is configured.
    const ga = `
    <script>window.dataLayer=window.dataLayer||[];window.track=function(n,p){p=p||{};dataLayer.push(Object.assign({event:n},p));if(typeof gtag==='function')gtag('event',n,p);};</script>` +
    (site.GTM_ID ? `
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${esc(site.GTM_ID)}');</script>` : '') +
    (site.GA_ID ? `
    <script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.GA_ID)}"></script>
    <script>function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(site.GA_ID)}');</script>` : '');
    const gtmNoscript = site.GTM_ID ? `
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${esc(site.GTM_ID)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : '';
    const navItem = (href, label) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${label}</a>`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#070d22">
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
    <link rel="preload" href="/fonts/marcellus.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/mulish.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/css/site.css?v=${ASSET_V}">
    ${jsonLd.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n    ')}${ga}
</head>
<body>${gtmNoscript}
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-header" data-header>
        <div class="header-inner">
            <a class="brand" href="/"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="25" cy="7" r="3.5"/><path d="M16 8c-3 3-7 5-7 10v2h14v-2c0-5-4-7-7-10zM16 4v4M7 21h18v7H7zM3 14v14M29 14v14"/></svg>${esc(site.SITE_NAME)}</a>
            <nav aria-label="Site">${navItem('/', 'Calendar')}${navItem('/taj-mahal-night-viewing-dates', 'All dates')}<a href="/#tours">Tours</a></nav>
        </div>
    </header>
    <main id="main">
${body}
    </main>
    <footer class="site-footer">
        <div class="wrap footer-grid">
            <div>
                <p class="footer-brand">${esc(site.SITE_NAME)}</p>
                <p class="muted">An independent planner, not affiliated with the Archaeological Survey of India (ASI). Night viewing dates follow the ASI's published rule, but the ASI confirms each month and can change or cancel nights. Always check <a href="https://asi.paygov.org.in/" rel="nofollow">the official booking portal</a>.</p>
            </div>
            <nav aria-label="More">
                <a href="/">Night viewing calendar</a>
                <a href="/taj-mahal-night-viewing-dates">All night viewing dates</a>
                ${site.SISTER_SITES.map(s => `<a href="${esc(s.url)}">${esc(s.label)}</a>`).join('')}
            </nav>
            <p class="small muted footer-legal">Some links are affiliate links (Viator, Vrbo). If you book through them we may earn a commission, at no extra cost to you. © ${new Date().getFullYear()} ${esc(site.SITE_NAME)}</p>
        </div>
    </footer>
    <script defer src="/vendor/suncalc.js?v=${ASSET_V}"></script>
    <script defer src="/js/moon-engine.js?v=${ASSET_V}"></script>
    <script defer src="/js/taj-engine.js?v=${ASSET_V}"></script>
    <script defer src="/js/ui.js?v=${ASSET_V}"></script>
    <script defer src="/js/affiliate.js?v=${ASSET_V}"></script>
    <script defer src="/js/signup.js?v=${ASSET_V}"></script>
    ${scripts.map(s => `<script defer src="${s}?v=${ASSET_V}"></script>`).join('\n    ')}
</body>
</html>`;
}

function nightsList(w, sale = {}) {
    return `<ul class="nights">${w.nights.map(n => {
        const d = fmtIso(n.iso, { weekday: 'short', month: 'short', day: 'numeric' });
        if (n.status !== 'open') return `<li class="nt ${n.status}"><time datetime="${n.iso}">${esc(d)}</time><span>${STATUS[n.status]}</span></li>`;
        const st = sale[n.iso];
        const what = st ? SALE[st.status] : (n.best.start <= 20 ? 'Any batch' : 'From ' + esc(T.hhmm(n.best.start)));
        return `<li class="nt open${n.offset === 0 ? ' full' : ''}${st ? ' ' + st.status : ''}"><time datetime="${n.iso}">${esc(d)}</time><span>${what}</span></li>`;
    }).join('')}</ul>`;
}

function datesTable(windows) {
    const sale = tickets.upcoming(todayIst());
    return `<div class="dates">${windows.map(w => {
        const open = w.nights.filter(n => n.status === 'open').length;
        return `<div class="dates-row${open ? '' : ' none'}">
            <div class="dates-month"><h3>${esc(fmtIso(w.fullMoonNight, { month: 'long', year: 'numeric' }))}</h3><p>${open ? `${open} night${open > 1 ? 's' : ''}, full moon ${esc(fmtIso(w.fullMoonNight, { month: 'short', day: 'numeric' }))}` : 'No night viewing this month'}</p></div>
            ${nightsList(w, sale)}
        </div>`;
    }).join('')}</div>`;
}

function nextOpen(now) {
    for (const w of T.windows(now, 4)) {
        const open = w.nights.filter(n => n.status === 'open' && n.iso >= E.isoIn(now, T.TAJ.tz));
        if (open.length) return { w, open };
    }
    return null;
}

function tours() {
    return `
    <section id="tours" class="tours">
        <div class="wrap">
            <div class="section-head">
                <h2>Getting there, and staying for sunrise</h2>
                <p>Night viewing tickets come only from the ASI. You'll need to be in Agra by evening, and most travelers stay the night to see the same marble at sunrise.</p>
            </div>
            <ul class="tour-list">${content.tours.map(t => `
                <li><div><h3>${esc(t.label)}</h3>${t.note ? `<p>${esc(t.note)}</p>` : ''}${t.gyg ? `<p class="alt-link">Also on ${aff(gyg(t.gyg), 'getyourguide', t.text, 'text-link', 'GetYourGuide')}</p>` : ''}</div>${aff(viatorSearch(t.text), 'viator', t.text, 'btn', 'Compare tours')}</li>`).join('')}
            </ul>
            <div class="extras">
                <div><h3>More around Agra</h3><ul>${content.addOns.map(a => `<li>${aff(viatorSearch(a.text), 'viator', a.text, 'text-link', esc(a.label))}${a.note ? `<p>${esc(a.note)}</p>` : ''}</li>`).join('')}</ul></div>
                <div><h3>Stay nearby</h3><ul>${content.stays.map(s => `<li>${aff(vrbo(s.where), 'vrbo', s.where, 'text-link', esc(s.label))}<p>Stay close to the East Gate (Shilpgram), where night visitors check in.</p></li>`).join('')}</ul></div>
            </div>
        </div>
    </section>`;
}

const faqBlock = (items) => `<div class="faq">${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><div class="faq-a"><p>${esc(a)}</p></div></details>`).join('')}</div>`;
const faqLd = (items) => ({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
});

// Ticket statuses and plan-B links for the calendar and hero (filled in by hand,
// see lib/tickets.js).
function ticketData() {
    const data = {
        portal: PORTAL,
        nights: tickets.upcoming(todayIst()),
        planB: content.planB.map(p => ({ label: p.label, note: p.note, item: p.text, href: viatorSearch(p.text), gyg: p.gyg ? gyg(p.gyg) : null }))
    };
    return `<script>window.TAJ_TICKETS=${JSON.stringify(data).replace(/</g, '\\u003c')};</script>`;
}

function heroScene(nx) {
    const ticks = T.BATCHES.map(h => `<span data-tick>${T.hhmm(h).replace(':00', '').replace(/ [AP]M/, '')}</span>`).join('');
    return `
    <section class="hero" data-scene>
        <div class="hero-text wrap">
            <h1>The Taj Mahal by full moon</h1>
            <p class="hero-lead">Five nights a month, 400 people a night, in 30-minute batches. See which nights are open and which batch has the moon high enough to light the marble.</p>
            ${nx ? `<p class="hero-next">Next viewing nights: <strong>${nx.open.map(n => esc(fmtIso(n.iso, { month: 'short', day: 'numeric' }))).join(', ')}</strong>. Tickets open 7 days before each night.</p>` : ''}
        </div>
        <div class="scene-wrap">
            ${tajSvg()}
            <div class="scene-controls">
                <div class="wrap controls-inner">
                    <div class="control">
                        <p class="control-label" id="nights-label">Viewing night</p>
                        <div class="chips" data-nights role="group" aria-labelledby="nights-label"></div>
                    </div>
                    <div class="control grow">
                        <label class="control-label" for="batch">Entry batch (PM)</label>
                        <input id="batch" type="range" min="0" max="7" step="1" value="0" data-batch>
                        <div class="ticks" aria-hidden="true">${ticks}</div>
                        <p class="readout" data-readout aria-live="polite"></p>
                    </div>
                </div>
            </div>
        </div>
    </section>`;
}

function homePage(now = new Date()) {
    const nx = nextOpen(now);
    const body = `
    ${ticketData()}
    ${heroScene(nx)}
    <section id="calendar" class="planner" data-taj>
        <div class="wrap">
            <div class="section-head">
                <h2>Night viewing calendar</h2>
                <p>Dates in India time (IST). Choose a night to compare its 8 batches, see when tickets go on sale, and check the forecast.</p>
            </div>
            <div class="planner-body">
                <div class="cal">
                    <div class="cal-head">
                        <button type="button" class="icon-btn" data-prev aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
                        <p class="cal-month" data-month-label aria-live="polite"></p>
                        <button type="button" class="icon-btn" data-next aria-label="Next month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
                    </div>
                    <div class="cal-grid" data-grid></div>
                    <ul class="legend">
                        <li><i class="open"></i>Night viewing</li>
                        <li><i class="open full"></i>Full moon night</li>
                        <li><i class="open soldout"></i>Sold out online</li>
                        <li><i class="closed"></i>Closed Friday</li>
                        <li><i class="ramadan"></i>No viewing, Ramadan</li>
                        <li><i class="plain"></i>Day visits only</li>
                    </ul>
                </div>
                <aside class="night" data-details aria-live="polite"><p class="muted">Choose a night to see its details.</p></aside>
            </div>
        </div>
    </section>

    <section class="rules">
        <div class="wrap rules-grid">
            <div>
                <h2>How night viewing works</h2>
                <dl class="facts">${content.rules.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
                <p class="small muted source">Source: <a href="https://tajmahal.gov.in/night-view.aspx">tajmahal.gov.in</a></p>
            </div>
            <div class="advice">
                <h2>Choosing a night and batch</h2>
                <ul>
                    <li><h3>Before the full moon</h3><p>The moon is already high at 8 PM, so every batch is well lit.</p></li>
                    <li><h3>The full moon night</h3><p>The brightest moon, but it's still climbing during the first batch.</p></li>
                    <li><h3>After the full moon</h3><p>The moon rises later each night. Book a later batch or it may be barely above the trees.</p></li>
                    <li><h3>Fridays and Ramadan</h3><p>No night viewing at all. The calendar greys these nights out.</p></li>
                </ul>
            </div>
        </div>
    </section>

    ${tours()}

    <section class="signup-band" data-signup data-signup-placement="home" hidden></section>

    <section class="upcoming">
        <div class="wrap">
            <div class="section-head"><h2>Upcoming night viewing dates</h2><p>The next six full moons, with Fridays and Ramadan taken out.</p></div>
            ${datesTable(T.windows(now, 6))}
            <p class="more-link"><a class="text-link" href="/taj-mahal-night-viewing-dates">See all dates for the next 12 months</a></p>
        </div>
    </section>

    <section class="faq-section"><div class="wrap"><h2>Questions about night viewing</h2>${faqBlock(content.faq)}</div></section>`;
    return layout({
        title: 'Taj Mahal Night Viewing Calendar: Full Moon Dates, Batches & Tickets',
        description: 'Which nights the Taj Mahal is open under the full moon, which batch has the best moonlight, Friday and Ramadan closures, ticket rules and weather. Updated for 2027.',
        path: '/', body, scripts: ['/js/hero.js', '/js/calendar.js'],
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
    <section class="page-head">
        <div class="wrap">
            <h1>Taj Mahal night viewing dates ${esc(years)}</h1>
            <p class="hero-lead">Every full moon's viewing nights for the next year, with Friday and Ramadan closures removed and the batch to book for each night. Tickets open on the ASI portal 7 days before each date.</p>
        </div>
    </section>
    <section class="upcoming">
        <div class="wrap">
            ${datesTable(ws)}
            <p class="small muted note">Full moon times are calculated astronomically; the ASI sets the official nights and has occasionally shifted them by a day. Ramadan dates are expected dates and depend on the moon sighting.</p>
            <p class="more-link"><a class="btn" href="/#calendar">Open the interactive calendar</a></p>
        </div>
    </section>
    ${tours()}`;
    return layout({
        title: `Taj Mahal Night Viewing Dates ${years} (Full Moon Calendar)`,
        description: `All Taj Mahal full moon night viewing dates for ${years}, with Friday and Ramadan closures and the best batch time for each night.`,
        path: '/taj-mahal-night-viewing-dates', body
    });
}

function notFoundPage() {
    return layout({ title: 'Page not found', description: 'Page not found.', path: '/404', body: '<section class="page-head"><div class="wrap"><h1>Page not found</h1><p class="hero-lead"><a class="text-link" href="/">Go to the night viewing calendar</a></p></div></section>' });
}

module.exports = { homePage, datesPage, notFoundPage };
