// Moon engine shared by the browser calendar and the server (SEO tables, emails).
//
// Everything is computed for a destination's own time zone, so the same code
// rates a night in Florida, Jamaica or Holbox correctly. Depends on SunCalc
// (global in the browser, require('suncalc') on the server).
//
// A destination looks like:
//   { lat, lon, tz: 'America/New_York', window: [20.5, 23] }   // local hours; end may pass 24
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('suncalc'));
    else root.MoonEngine = factory(root.SunCalc);
})(typeof self !== 'undefined' ? self : this, function (SunCalc) {
    'use strict';
    var DAY = 86400000;
    var RAD = Math.PI / 180;
    var LEVELS = ['best', 'good', 'fair', 'poor'];

    // ---------------------------------------------------------------- time zones
    var fmtCache = {};
    function partsIn(date, tz) {
        var f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
            timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short'
        }));
        var o = {};
        f.formatToParts(date).forEach(function (p) { o[p.type] = p.value; });
        return {
            y: +o.year, m: +o.month - 1, d: +o.day, hh: +o.hour % 24, mm: +o.minute, ss: +o.second,
            dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday)
        };
    }

    function offsetMs(date, tz) {
        var p = partsIn(date, tz);
        var asUtc = Date.UTC(p.y, p.m, p.d, p.hh, p.mm, p.ss);
        return asUtc - Math.floor(date.getTime() / 1000) * 1000;
    }

    // Wall-clock time in tz -> Date. Hours past 24 roll into the next day.
    function zoned(y, m, d, hours, tz) {
        var h = Math.floor(hours), min = Math.round((hours - h) * 60);
        var guess = Date.UTC(y, m, d, h, min);
        var t = guess - offsetMs(new Date(guess), tz);
        var off2 = offsetMs(new Date(t), tz);
        if (guess - off2 !== t) t = guess - off2; // DST edge
        return new Date(t);
    }

    function isoIn(date, tz) {
        var p = partsIn(date, tz);
        return p.y + '-' + String(p.m + 1).padStart(2, '0') + '-' + String(p.d).padStart(2, '0');
    }

    function addDaysIso(iso, n) {
        var d = new Date(iso + 'T12:00:00Z');
        d.setUTCDate(d.getUTCDate() + n);
        return d.toISOString().slice(0, 10);
    }

    function dowOfIso(iso) { return new Date(iso + 'T12:00:00Z').getUTCDay(); }

    // ---------------------------------------------------------- new / full moon
    // Jean Meeus, Astronomical Algorithms ch. 49 (main periodic terms; a few
    // minutes' accuracy, plenty at day precision).
    function phaseJDE(k, full) {
        var T = k / 1236.85;
        var JDE = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
            - 0.00000015 * T * T * T + 0.00000000073 * T * T * T * T;
        var E = 1 - 0.002516 * T - 0.0000074 * T * T;
        var M = (2.5534 + 29.1053567 * k - 0.0000014 * T * T) * RAD;
        var Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * RAD;
        var F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * RAD;
        var Om = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * RAD;
        var c = full
            ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]
            : [-0.40720, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
        JDE += c[0] * Math.sin(Mp) + c[1] * E * Math.sin(M)
            + c[2] * Math.sin(2 * Mp) + c[3] * Math.sin(2 * F)
            + c[4] * E * Math.sin(Mp - M) + c[5] * E * Math.sin(Mp + M)
            + c[6] * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F)
            - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M)
            - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F)
            + 0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * Mp - M)
            - 0.00017 * Math.sin(Om);
        return JDE;
    }

    function jdToDate(jd) { return new Date((jd - 2440587.5) * DAY); }

    // Moon phase instants (new or full) from `from`, `count` of them.
    function phases(from, count, full) {
        var k = Math.floor((from.getTime() / DAY + 2440587.5 - 2451550.09766) / 29.530588861) - 1;
        var out = [];
        for (var i = 0; out.length < count && i < count + 4; i++, k++) {
            var d = jdToDate(phaseJDE(full ? k + 0.5 : k, full));
            if (d.getTime() >= from.getTime()) out.push(d);
        }
        return out;
    }

    // The local evening a phase instant belongs to: the night (evening date)
    // whose midnight is closest to it.
    function nightOf(instant, tz) { return isoIn(new Date(instant.getTime() - DAY / 2), tz); }

    // ------------------------------------------------------- dark-night rating
    function moonSamples(start, end, lat, lon, stepMin) {
        var out = [];
        for (var t = start.getTime(); t <= end.getTime(); t += stepMin * 60000) {
            var pos = SunCalc.getMoonPosition(new Date(t), lat, lon);
            out.push({ t: t, alt: pos.altitude, az: pos.azimuth });
        }
        return out;
    }

    // How much moonlight there is, 0..1: illumination x how high the moon is
    // (a moon near the horizon is dimmed by the atmosphere).
    function lightAt(sample, illum) {
        if (sample.alt <= 0) return 0;
        return illum * Math.min(1, 0.35 + 1.3 * Math.sin(sample.alt));
    }

    function levelFor(light) {
        if (light < 0.06) return 'best';
        if (light < 0.16) return 'good';
        if (light < 0.38) return 'fair';
        return 'poor';
    }

    // Rates the evening of local date y-m-d at a destination.
    // Returns { level, split, bestStart, bestEnd, moonUpFraction, illumination,
    //           rise, set, darkMinutes }.
    function rateDarkNight(y, m, d, dest) {
        var start = zoned(y, m, d, dest.window[0], dest.tz);
        var end = zoned(y, m, d, dest.window[1], dest.tz);
        var mid = new Date((start.getTime() + end.getTime()) / 2);
        var illum = SunCalc.getMoonIllumination(mid).fraction;
        var s = moonSamples(start, end, dest.lat, dest.lon, 10);
        var lights = s.map(function (x) { return lightAt(x, illum); });
        var up = s.filter(function (x) { return x.alt > 0; }).length / s.length;
        var avg = lights.reduce(function (a, b) { return a + b; }, 0) / lights.length;

        // Darkest continuous stretch of at least ~1 hour (a tour's length).
        var run = Math.min(6, s.length);
        var bestIdx = 0, bestVal = Infinity;
        for (var i = 0; i + run <= s.length; i++) {
            var v = 0;
            for (var j = i; j < i + run; j++) v += lights[j];
            v /= run;
            if (v < bestVal - 1e-9) { bestVal = v; bestIdx = i; }
        }
        var darkMinutes = lights.filter(function (l) { return l < 0.06; }).length * 10;

        var whole = levelFor(avg);
        var best = levelFor(bestVal);
        var split = LEVELS.indexOf(best) < LEVELS.indexOf(whole) && darkMinutes >= 60;

        var times = [SunCalc.getMoonTimes(start, dest.lat, dest.lon, true),
                     SunCalc.getMoonTimes(end, dest.lat, dest.lon, true)];
        var rise = null, set = null;
        times.forEach(function (mt) {
            if (!rise && mt.rise && mt.rise >= start && mt.rise <= end) rise = mt.rise;
            if (!set && mt.set && mt.set >= start && mt.set <= end) set = mt.set;
        });

        return {
            level: split ? best : whole,
            wholeLevel: whole,
            split: split,
            bestStart: new Date(s[bestIdx].t),
            bestEnd: new Date(s[Math.min(s.length - 1, bestIdx + run - 1)].t + 10 * 60000),
            moonUpFraction: up,
            illumination: illum,
            rise: rise,
            set: set,
            darkMinutes: darkMinutes,
            windowStart: start,
            windowEnd: end
        };
    }

    // Moonrise / moonset during the local calendar day y-m-d in tz. (SunCalc's
    // own day is the UTC day, which is wrong far from UTC.)
    function moonTimesLocal(y, m, d, lat, lon, tz) {
        var s = zoned(y, m, d, 0, tz), e = zoned(y, m, d, 24, tz), out = { rise: null, set: null };
        [new Date(s.getTime() - DAY), s, new Date(s.getTime() + DAY / 2), e].forEach(function (t) {
            var mt = SunCalc.getMoonTimes(t, lat, lon, true);
            if (!out.rise && mt.rise && mt.rise >= s && mt.rise < e) out.rise = mt.rise;
            if (!out.set && mt.set && mt.set >= s && mt.set < e) out.set = mt.set;
        });
        return out;
    }

    // Moon phase name + emoji from SunCalc's phase (0 new .. 0.5 full .. 1).
    function phaseName(date) {
        var p = SunCalc.getMoonIllumination(date).phase;
        if (p < 0.02 || p >= 0.98) return { name: 'New Moon', emoji: '🌑' };
        if (p < 0.235) return { name: 'Waxing Crescent', emoji: '🌒' };
        if (p < 0.265) return { name: 'First Quarter', emoji: '🌓' };
        if (p < 0.485) return { name: 'Waxing Gibbous', emoji: '🌔' };
        if (p < 0.515) return { name: 'Full Moon', emoji: '🌕' };
        if (p < 0.735) return { name: 'Waning Gibbous', emoji: '🌖' };
        if (p < 0.765) return { name: 'Last Quarter', emoji: '🌗' };
        return { name: 'Waning Crescent', emoji: '🌘' };
    }

    function timeIn(date, tz, locale) {
        if (!date || isNaN(date.getTime())) return '—';
        return new Intl.DateTimeFormat(locale || 'en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(date);
    }

    return {
        DAY: DAY,
        partsIn: partsIn, zoned: zoned, isoIn: isoIn, addDaysIso: addDaysIso, dowOfIso: dowOfIso,
        phases: phases, nightOf: nightOf,
        newMoons: function (from, n) { return phases(from, n, false); },
        fullMoons: function (from, n) { return phases(from, n, true); },
        moonSamples: moonSamples, lightAt: lightAt, levelFor: levelFor,
        rateDarkNight: rateDarkNight, moonTimesLocal: moonTimesLocal, phaseName: phaseName, timeIn: timeIn
    };
});
