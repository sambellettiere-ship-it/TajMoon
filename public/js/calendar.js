// Interactive Taj Mahal night-viewing calendar.
(function () {
    var root = document.querySelector('[data-taj]');
    if (!root || !window.TajEngine || !window.SunCalc) return;
    var E = window.MoonEngine, T = window.TajEngine, TZ = T.TAJ.tz;
    var grid = root.querySelector('[data-grid]'), label = root.querySelector('[data-month-label]');
    var modal = document.getElementById('day-modal'), body = modal.querySelector('[data-modal-body]');
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LEVEL = { best: 'Moon high', good: 'Climbing', fair: 'Low', poor: 'Not up yet' };
    var today = E.isoIn(new Date(), TZ);
    var view = { y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 };
    var weather = {}, cache = {};

    function iso(y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
    function nice(k, o) { return new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o)); }
    function rate(k) { return cache[k] || (cache[k] = T.rateNight(k)); }
    function short(h) { var H = Math.floor(h), M = Math.round((h % 1) * 60); return (H % 12 || 12) + (M ? ':' + String(M).padStart(2, '0') : '') + ' PM'; }

    function render() {
        label.textContent = MONTHS[view.m] + ' ' + view.y;
        var html = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(function (w) { return '<div class="dow">' + w + '</div>'; }).join('');
        var first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
        var days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
        for (var i = 0; i < first; i++) html += '<div></div>';
        for (var d = 1; d <= days; d++) {
            var k = iso(view.y, view.m, d), r = rate(k), dow = E.dowOfIso(k);
            var cls = 'day', sub = '', aria;
            if (r.viewing && r.status === 'open') {
                cls += r.best.start <= 20.5 ? ' lvl-best' : ' lvl-good';
                sub = '<small>' + (r.best.start <= 20 ? 'any time' : 'from ' + short(r.best.start)) + '</small>';
                aria = 'night viewing, best from ' + T.hhmm(r.best.start);
            } else if (dow === 5) { cls += ' closed'; aria = 'closed Friday'; }
            else if (r.viewing && r.status === 'ramadan') { cls += ' ramadan'; aria = 'no night viewing, Ramadan'; }
            else { cls += ' plain'; aria = 'day visits only'; }
            if (r.viewing && r.offset === 0) sub = '<span class="mk">🌕</span>' + sub;
            if (k < today) cls += ' past';
            if (k === today) cls += ' today';
            var w = weather[k] ? '<span class="wx" title="' + weather[k].desc + '">' + weather[k].emoji + '</span>' : '';
            html += '<button type="button" class="' + cls + '" data-day="' + d + '" aria-label="' + MONTHS[view.m] + ' ' + d + ': ' + aria + '">' + d + sub + w + '</button>';
        }
        grid.innerHTML = html;
    }

    // Weather for 8 PM–midnight IST: clouds, visibility (fog), rain chance.
    var WX = [[0, '✨', 'Clear'], [2, '⛅', 'Partly cloudy'], [3, '☁️', 'Overcast'], [48, '🌫️', 'Fog'], [67, '🌧️', 'Rain'], [82, '🌦️', 'Showers'], [99, '⛈️', 'Thunderstorms']];
    function wx(c) { for (var i = 0; i < WX.length; i++) if (c <= WX[i][0]) return WX[i]; return WX[WX.length - 1]; }
    fetch('/api/weather').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || !data.hourly) return;
        var h = data.hourly, b = {};
        h.time.forEach(function (t, i) { var hr = +t.slice(11, 13); if (hr >= 20) (b[t.slice(0, 10)] = b[t.slice(0, 10)] || []).push(i); });
        Object.keys(b).forEach(function (k) {
            var idx = b[k], avg = function (a) { return idx.reduce(function (s, i) { return s + (a[i] || 0); }, 0) / idx.length; };
            var worst = idx.reduce(function (m, i) { return Math.max(m, h.weather_code[i]); }, 0);
            var vis = Math.min.apply(null, idx.map(function (i) { return h.visibility[i]; }));
            var w = vis < 1000 ? WX[3] : wx(worst);
            weather[k] = { emoji: w[1], desc: w[2], clouds: avg(h.cloud_cover), rain: avg(h.precipitation_probability), temp: avg(h.temperature_2m), vis: vis };
        });
        render();
    }).catch(function () { });

    function open(d) {
        var k = iso(view.y, view.m, d), r = rate(k), dow = E.dowOfIso(k);
        var noon = E.zoned(view.y, view.m, d, 12, TZ);
        var sun = SunCalc.getTimes(noon, T.TAJ.lat, T.TAJ.lon);
        var mt = E.moonTimesLocal(view.y, view.m, d, T.TAJ.lat, T.TAJ.lon, TZ);
        var t = function (x) { return E.timeIn(x, TZ); };
        var w = weather[k];
        var html = '<p class="eyebrow">Taj Mahal, Agra · IST</p><h3>' + nice(k, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '</h3>';

        if (r.viewing && r.status === 'open') {
            var tickets = E.addDaysIso(k, -7);
            html += '<span class="pill lvl-best">Night viewing night' + (r.offset === 0 ? ' · full moon' : '') + '</span>' +
                '<p class="tip">' + (r.best.start <= 20
                    ? 'The moon is already high at 8 PM, so every batch has good moonlight (' + Math.round(r.illum * 100) + '% full).'
                    : 'The moon rises later tonight and is still low at 8 PM. Book the ' + T.hhmm(r.best.start) + ' batch or later, when it\'s high enough to light the Taj.') +
                (r.batches[r.batches.length - 1].behind ? ' Late in the evening the moon is in the southern sky, behind you as you face the Taj, lighting its front.' : '') + '</p>' +
                '<table class="batches"><thead><tr><th>Batch</th><th>Moon</th><th>Light</th></tr></thead><tbody>' +
                r.batches.map(function (b) {
                    return '<tr class="' + (b === r.best ? 'pick' : '') + '"><td>' + b.label + '</td><td>' + (b.altDeg > 0 ? b.altDeg + '° ' + b.dir : 'below horizon') + '</td>' +
                        '<td><span class="bar lvl-' + b.level + '" style="width:' + Math.max(6, Math.round(b.light * 100)) + '%"></span><span class="small">' + LEVEL[b.level] + '</span></td></tr>';
                }).join('') + '</tbody></table>' +
                '<p class="small">🎟️ Tickets on sale from <strong>' + nice(tickets, { weekday: 'short', month: 'short', day: 'numeric' }) + '</strong> on <a href="https://asi.paygov.org.in/" target="_blank" rel="noopener">asi.paygov.org.in</a>, or the day before at the ASI office, 22 Mall Road, Agra. Report to Shilpgram (East Gate) 30 minutes before your batch with photo ID.</p>';
        } else if (dow === 5) {
            html += '<span class="pill closed">Closed Friday</span><p class="tip">The Taj Mahal is closed to visitors every Friday, day and night.</p>';
        } else if (r.viewing && r.status === 'ramadan') {
            html += '<span class="pill ramadan">No night viewing (Ramadan)</span><p class="tip">Night viewing is suspended during Ramadan. Day visits run as usual (closed Fridays).</p>';
        } else {
            html += '<span class="pill plain">Day visits only</span><p class="tip">Night viewing runs only on the full moon night and two nights either side. The Taj is open for day visits from sunrise to sunset.</p>';
        }
        html += '<dl class="stats"><div><dt>Sunrise</dt><dd>' + t(sun.sunrise) + '</dd></div><div><dt>Sunset</dt><dd>' + t(sun.sunset) + '</dd></div>' +
            '<div><dt>Moonrise</dt><dd>' + t(mt.rise) + '</dd></div><div><dt>Moon</dt><dd>' + E.phaseName(noon).emoji + ' ' + Math.round(SunCalc.getMoonIllumination(E.zoned(view.y, view.m, d, 22, TZ)).fraction * 100) + '% lit</dd></div></dl>';
        if (w) html += '<div class="wx-card"><strong>' + w.emoji + ' ' + w.desc + ' · 8 PM–midnight</strong><span>' + Math.round(w.temp) + '°C · clouds ' + Math.round(w.clouds) + '% · rain chance ' + Math.round(w.rain) + '% · visibility ' + (w.vis >= 10000 ? '10+ km' : (w.vis / 1000).toFixed(1) + ' km') + '</span>' + (w.vis < 1000 ? '<span class="warn">Fog forecast: the Taj may be hard to see.</span>' : '') + '</div>';
        html += '<a class="btn" href="#tours" data-close>Tours and stays in Agra</a>';
        body.innerHTML = html;
        body.querySelector('[data-close]').addEventListener('click', function () { modal.close(); });
        if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
        if (typeof gtag === 'function') gtag('event', 'day_open', { viewing: r.viewing ? r.status : 'none' });
    }

    grid.addEventListener('click', function (e) { var b = e.target.closest('[data-day]'); if (b) open(+b.getAttribute('data-day')); });
    root.querySelector('[data-prev]').addEventListener('click', function () { view.m--; if (view.m < 0) { view.m = 11; view.y--; } render(); });
    root.querySelector('[data-next]').addEventListener('click', function () { view.m++; if (view.m > 11) { view.m = 0; view.y++; } render(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    render();
})();
