// Night-viewing calendar with an inline details panel.
(function () {
    var root = document.querySelector('[data-taj]');
    if (!root || !window.TajEngine || !window.SunCalc) return;
    var E = window.MoonEngine, T = window.TajEngine, TZ = T.TAJ.tz;
    var grid = root.querySelector('[data-grid]'), label = root.querySelector('[data-month-label]');
    var details = root.querySelector('[data-details]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LEVEL = { best: 'High', good: 'Climbing', fair: 'Low', poor: 'Not up' };
    var today = E.isoIn(new Date(), TZ);
    var view = { y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 };
    var weather = {}, cache = {}, selected = null;
    var TK = window.TAJ_TICKETS || { nights: {}, planB: [], portal: 'https://asi.paygov.org.in/' };
    function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function sale(k) { return TK.nights[k] || null; }

    function iso(y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
    function nice(k, o) { return new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o)); }
    function rate(k) { return cache[k] || (cache[k] = T.rateNight(k)); }
    function short(h) { var H = Math.floor(h), M = Math.round((h % 1) * 60); return (H % 12 || 12) + (M ? ':' + String(M).padStart(2, '0') : '') + ' PM'; }
    function kind(k) {
        var r = rate(k), dow = E.dowOfIso(k);
        if (r.viewing && r.status === 'open') return 'open';
        if (dow === 5) return 'closed';
        if (r.viewing && r.status === 'ramadan') return 'ramadan';
        return 'plain';
    }

    function render(dir) {
        label.textContent = MONTHS[view.m] + ' ' + view.y;
        var narrow = window.innerWidth < 520;
        var html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function (w) { return '<span class="dow" aria-hidden="true">' + (narrow ? w[0] : w) + '</span>'; }).join('');
        var first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
        var days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
        for (var i = 0; i < first; i++) html += '<span></span>';
        for (var d = 1; d <= days; d++) {
            var k = iso(view.y, view.m, d), r = rate(k), c = kind(k);
            var sub = '', aria = { open: 'night viewing', closed: 'closed, Friday', ramadan: 'no night viewing, Ramadan', plain: 'day visits only' }[c];
            var st = c === 'open' && k >= today ? sale(k) : null;
            if (c === 'open') { sub = '<small>' + (st ? (st.status === 'sold-out' ? 'Sold out' : 'Selling fast') : (r.best.start <= 20 ? 'Any batch' : 'From ' + short(r.best.start))) + '</small>'; aria += st ? ', ' + (st.status === 'sold-out' ? 'sold out online' : 'selling fast') : ', best from ' + T.hhmm(r.best.start); }
            var cls = 'day ' + c + (st ? (st.status === 'sold-out' ? ' soldout' : ' fast') : '') + (r.viewing && r.offset === 0 ? ' full' : '') + (k < today ? ' past' : '') + (k === today ? ' today' : '') + (k === selected ? ' selected' : '');
            var w = weather[k] && c === 'open' ? '<span class="wx" title="' + weather[k].desc + '">' + weather[k].emoji + '</span>' : '';
            html += '<button type="button" class="' + cls + '" data-day="' + k + '" aria-pressed="' + (k === selected) + '" aria-label="' + nice(k, { weekday: 'long', month: 'long', day: 'numeric' }) + ': ' + aria + '"><span class="d-num">' + d + '</span>' + sub + w + '</button>';
        }
        grid.innerHTML = html;
        if (dir && !reduce) { grid.classList.remove('turn-next', 'turn-prev'); void grid.offsetWidth; grid.classList.add(dir > 0 ? 'turn-next' : 'turn-prev'); }
    }

    // Forecast for 8 PM–midnight: clouds, rain, visibility (fog).
    var WX = [[0, '✨', 'Clear'], [2, '⛅', 'Partly cloudy'], [3, '☁️', 'Overcast'], [48, '🌫️', 'Fog'], [67, '🌧️', 'Rain'], [82, '🌦️', 'Showers'], [99, '⛈️', 'Thunderstorms']];
    function wx(c) { for (var i = 0; i < WX.length; i++) if (c <= WX[i][0]) return WX[i]; return WX[WX.length - 1]; }
    fetch('/api/weather').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || !data.hourly) return;
        var h = data.hourly, b = {};
        h.time.forEach(function (t, i) { if (+t.slice(11, 13) >= 20) (b[t.slice(0, 10)] = b[t.slice(0, 10)] || []).push(i); });
        Object.keys(b).forEach(function (k) {
            var idx = b[k], avg = function (a) { return idx.reduce(function (s, i) { return s + (a[i] || 0); }, 0) / idx.length; };
            var worst = idx.reduce(function (m, i) { return Math.max(m, h.weather_code[i]); }, 0);
            var vis = Math.min.apply(null, idx.map(function (i) { return h.visibility ? h.visibility[i] : 99999; }));
            var w = vis < 1000 ? WX[3] : wx(worst);
            weather[k] = { emoji: w[1], desc: w[2], clouds: avg(h.cloud_cover), rain: avg(h.precipitation_probability), temp: avg(h.temperature_2m), vis: vis };
        });
        render();
        if (selected) show(selected, false, true);
    }).catch(function () { });

    // Where tickets stand for an open night: not on sale yet, on sale (with a
    // link to check seats), selling fast, or sold out with plan-B tours.
    function checkLink(cls, text) {
        return '<a class="' + cls + '" href="' + esc(TK.portal) + '" target="_blank" rel="noopener" data-portal>' + text + '</a>';
    }
    function howTo() {
        return '<details class="howto"><summary>How to check seats</summary><ol><li>Choose <b>Agra</b>, then <b>Taj Mahal Night View</b>.</li><li>Pick the date and a visit time (batch).</li><li><b>Ticket Availability</b> is the seats left in that batch. 0 means it\'s sold out online.</li></ol></details>';
    }
    function tickets(k) {
        if (k < today) return '';
        var st = sale(k), opens = E.addDaysIso(k, -7);
        var checked = st && st.checked ? ' <span class="n-checked">Checked ' + nice(st.checked, { month: 'short', day: 'numeric' }) + '</span>' : '';
        var note = st && st.note ? '<p>' + esc(st.note) + '</p>' : '';
        if (st && st.status === 'sold-out') {
            return '<div class="n-sale soldout"><p class="n-sale-h">Sold out online' + checked + '</p>' + note +
                '<p>The ASI office at 22 Mall Road, Agra, sells tickets the day before, but there may be none left. ' + checkLink('text-link', 'Check the portal for returns') + '</p></div>' +
                (TK.planB.length ? '<div class="planb"><p class="planb-h">Other ways to see the Taj this trip</p><ul>' + TK.planB.map(function (p, i) {
                    return '<li><a class="' + (i === 0 ? 'btn' : 'text-link') + '" href="' + esc(p.href) + '" target="_blank" rel="sponsored noopener" data-aff="viator" data-aff-item="' + esc(p.item) + '">' + esc(p.label) + '</a>' + (p.note ? '<p>' + esc(p.note) + '</p>' : '') + (p.gyg ? '<p class="alt-link">Also on <a class="text-link" href="' + esc(p.gyg) + '" target="_blank" rel="sponsored noopener" data-aff="getyourguide" data-aff-item="' + esc(p.item) + '">GetYourGuide</a></p>' : '') + '</li>';
                }).join('') + '</ul></div>' : '');
        }
        if (today < opens) {
            return '<div class="n-sale"><p class="n-sale-h">Tickets go on sale ' + nice(opens, { weekday: 'long', month: 'short', day: 'numeric' }) + '</p>' +
                '<p>Online at the ASI portal, 7 days ahead, or the day before at the ASI office, 22 Mall Road, Agra. Each batch has only 50 places.</p></div>';
        }
        return '<div class="n-sale' + (st ? ' fast' : ' onsale') + '"><p class="n-sale-h">' + (st ? 'Selling fast' : 'Tickets on sale now') + checked + '</p>' + note +
            '<p>Seats are sold per batch on the official ASI portal.</p>' + checkLink('btn btn-gold', 'Check seats on the ASI portal') + howTo() + '</div>';
    }

    function show(k, scroll, quiet) {
        selected = k;
        grid.querySelectorAll('.day').forEach(function (b) { var on = b.getAttribute('data-day') === k; b.classList.toggle('selected', on); b.setAttribute('aria-pressed', on); });
        var r = rate(k), c = kind(k), p = k.split('-').map(Number);
        var noon = E.zoned(p[0], p[1] - 1, p[2], 12, TZ);
        var sun = SunCalc.getTimes(noon, T.TAJ.lat, T.TAJ.lon);
        var mt = E.moonTimesLocal(p[0], p[1] - 1, p[2], T.TAJ.lat, T.TAJ.lon, TZ);
        var t = function (x) { return E.timeIn(x, TZ); };
        var w = weather[k];
        var html = '<p class="n-date">' + nice(k, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '</p>';
        if (c === 'open') {
            html += '<p class="n-verdict">Night viewing' + (r.offset === 0 ? ', full moon' : '') + '</p>' +
                '<p class="n-tip">' + (r.best.start <= 20
                    ? 'The moon is already high at 8 PM, so every batch is well lit (' + Math.round(r.illum * 100) + '% full).'
                    : 'The moon rises later tonight. Book the ' + T.hhmm(r.best.start) + ' batch or later, when it\'s high enough to light the Taj.') + '</p>' +
                '<ol class="batches" aria-label="Moon height by batch">' + r.batches.map(function (b) {
                    return '<li class="' + b.level + (b === r.best ? ' pick' : '') + '"><span class="b-bar"><i style="height:' + Math.max(6, Math.min(100, Math.round(Math.max(0, b.altDeg) / 60 * 100))) + '%"></i></span>' +
                        '<span class="b-time">' + T.hhmm(b.start).replace(/ [AP]M/, '') + '</span><span class="b-lv">' + LEVEL[b.level] + '</span></li>';
                }).join('') + '</ol>' +
                tickets(k);
        } else if (c === 'closed') {
            html += '<p class="n-verdict muted-v">Closed</p><p class="n-tip">The Taj Mahal is closed to visitors every Friday, day and night.</p>';
        } else if (c === 'ramadan') {
            html += '<p class="n-verdict muted-v">No night viewing</p><p class="n-tip">Night viewing is suspended during Ramadan. Day visits run as usual, except Fridays.</p>';
        } else {
            html += '<p class="n-verdict muted-v">Day visits only</p><p class="n-tip">Night viewing runs only on the full moon night and the two nights either side. The Taj is open for day visits from sunrise to sunset.</p>';
        }
        html += '<dl class="n-stats"><div><dt>Sunrise</dt><dd>' + t(sun.sunrise) + '</dd></div><div><dt>Sunset</dt><dd>' + t(sun.sunset) + '</dd></div>' +
            '<div><dt>Moonrise</dt><dd>' + t(mt.rise) + '</dd></div><div><dt>Moon</dt><dd>' + Math.round(SunCalc.getMoonIllumination(E.zoned(p[0], p[1] - 1, p[2], 22, TZ)).fraction * 100) + '% full</dd></div></dl>';
        if (w) html += '<p class="n-wx"><span class="n-wx-i" aria-hidden="true">' + w.emoji + '</span><span><strong>' + w.desc + '</strong> from 8 PM to midnight<br>' + Math.round(w.temp) + '°C, ' + Math.round(w.clouds) + '% cloud, visibility ' + (w.vis >= 10000 ? '10+ km' : (w.vis / 1000).toFixed(1) + ' km') + (w.vis < 1000 ? '. Fog may hide the Taj.' : '') + '</span></p>';
        else if (c === 'open') html += '<p class="n-wx muted">The forecast appears within 16 days of the date.</p>';
        var so = c === 'open' && k >= today && sale(k) && sale(k).status === 'sold-out';
        html += so && TK.planB.length ? '' : '<a class="btn" href="#tours">Plan the trip to Agra</a>';
        details.className = 'night ' + c;
        details.innerHTML = html;
        if (!reduce && !quiet) { void details.offsetWidth; details.classList.add('is-in'); }
        if (scroll && window.innerWidth < 900) details.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
        if (window.track && scroll) track('day_open', { viewing: c, night: k });
    }

    details.addEventListener('click', function (e) {
        if (e.target.closest('[data-portal]') && window.track) track('portal_click', { night: selected, ticket_status: (sale(selected) || {}).status || 'on-sale' });
    });
    grid.addEventListener('click', function (e) { var b = e.target.closest('[data-day]'); if (b) show(b.getAttribute('data-day'), true); });
    root.querySelector('[data-prev]').addEventListener('click', function () { view.m--; if (view.m < 0) { view.m = 11; view.y--; } render(-1); });
    root.querySelector('[data-next]').addEventListener('click', function () { view.m++; if (view.m > 11) { view.m = 0; view.y++; } render(1); });

    // Start on the next open viewing night.
    var first = null;
    T.windows(new Date(), 4).some(function (w) { var o = w.nights.filter(function (n) { return n.status === 'open' && n.iso >= today; }); if (o.length) { first = o[0].iso; return true; } return false; });
    if (first) { view = { y: +first.slice(0, 4), m: +first.slice(5, 7) - 1 }; selected = first; }
    render();
    show(selected || today, false, true);
})();
