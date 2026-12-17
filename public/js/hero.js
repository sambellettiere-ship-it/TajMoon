// Hero: pick a viewing night, drag through the 8 batches, and watch the real
// moon climb and the marble brighten.
(function () {
    var root = document.querySelector('[data-scene]');
    if (!root || !window.TajEngine) return;
    var E = window.MoonEngine, T = window.TajEngine, TZ = T.TAJ.tz;
    var svg = root.querySelector('svg.scene');
    var moon = svg.querySelector('#moon');
    var chips = root.querySelector('[data-nights]');
    var range = root.querySelector('[data-batch]');
    var out = root.querySelector('[data-readout]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) svg.querySelectorAll('animate').forEach(function (a) { a.remove(); });

    var LEVEL = { best: 'Moon high: the marble is well lit', good: 'Climbing: good light', fair: 'Low: partly behind the trees', poor: 'Not up yet' };
    var DIRS = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' };
    var today = E.isoIn(new Date(), TZ);
    var nights = [], night = null;

    // Next window with an open night.
    T.windows(new Date(), 4).some(function (w) {
        var open = w.nights.filter(function (n) { return n.status === 'open' && n.iso >= today; });
        if (open.length) { nights = open; return true; }
        return false;
    });
    if (!nights.length) { root.classList.add('no-nights'); return; }

    function soldOut(k) { var t = window.TAJ_TICKETS; return !!(t && t.nights[k] && t.nights[k].status === 'sold-out'); }
    function nice(k, o) { return new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o)); }
    function mix(a, b, t) {
        var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); });
        var pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
        return 'rgb(' + pa.map(function (v, i) { return Math.round(v + (pb[i] - v) * t); }).join(',') + ')';
    }

    function place(b) {
        // Sky mapping: east on the right, south in the middle, west on the left.
        // Squeeze into the part of the scene that's visible (phones crop the sides).
        var r = svg.getBoundingClientRect(), visW = r.width / Math.min(r.width / 1200, r.height / 640);
        var left = 600 - visW / 2 + visW * 0.08, right = 600 + visW / 2 - visW * 0.08;
        var bearing = (b.azDeg + 180 + 360) % 360;
        var x = right - Math.max(0, Math.min(1, (bearing - 90) / 180)) * (right - left);
        var y = b.altDeg <= 0 ? 520 : 452 - Math.min(1, b.altDeg / 70) * 390;
        moon.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)';
        var lit = Math.pow(Math.max(0, b.light), 0.75);
        svg.style.setProperty('--marble', mix('#262f57', '#eef0f4', lit));
        svg.style.setProperty('--marble-shade', mix('#1b2347', '#b9c0d4', lit));
        svg.style.setProperty('--recess', mix('#121936', '#59628a', lit));
        svg.style.setProperty('--glow', (lit * 0.55).toFixed(2));
        svg.style.setProperty('--moon-size', (0.55 + b.illum * 0.45).toFixed(2));
    }

    function update() {
        var i = +range.value, b = night.batches[i];
        place(b);
        var where = b.altDeg > 0 ? 'Moon ' + b.altDeg + '° high in the ' + DIRS[b.dir] : 'Moon still below the horizon';
        out.innerHTML = '<strong>' + b.label + '</strong><span>' + where + '. ' + LEVEL[b.level] + '.' + (b === night.best ? ' Recommended batch.' : '') + '</span>';
        root.querySelectorAll('[data-tick]').forEach(function (t, j) { t.classList.toggle('on', j === i); t.classList.toggle('best', night.batches[j] === night.best); });
    }

    function pick(k, animate) {
        night = Object.assign({ iso: k }, T.rateNight(k));
        night.batches.forEach(function (b) {
            var p = k.split('-').map(Number);
            var pos = SunCalc.getMoonPosition(E.zoned(p[0], p[1] - 1, p[2], b.start + 0.25, TZ), T.TAJ.lat, T.TAJ.lon);
            b.azDeg = pos.azimuth * 180 / Math.PI;
        });
        chips.querySelectorAll('button').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-k') === k); });
        range.value = night.batches.indexOf(night.best);
        if (animate && !reduce) {
            // Opening moment: the moon rises from the horizon to the recommended batch.
            place({ altDeg: -5, azDeg: night.batches[0].azDeg, light: 0, illum: night.illum, dir: 'E' });
            requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-live'); update(); }); });
        } else update();
    }

    chips.innerHTML = nights.map(function (n) {
        return '<button type="button" data-k="' + n.iso + '" aria-pressed="false">' + nice(n.iso, { weekday: 'short' }) + '<b>' + nice(n.iso, { month: 'short', day: 'numeric' }) + '</b>' + (soldOut(n.iso) ? '<i>Sold out</i>' : n.offset === 0 ? '<i>Full moon</i>' : '') + '</button>';
    }).join('');
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.getAttribute('data-k')); });
    range.addEventListener('input', update);
    window.addEventListener('resize', function () { if (night) place(night.batches[+range.value]); });
    pick(nights.find(function (n) { return n.offset === 0; }) ? nights.find(function (n) { return n.offset === 0; }).iso : nights[0].iso, true);
})();
