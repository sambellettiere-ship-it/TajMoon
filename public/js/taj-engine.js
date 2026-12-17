// Taj Mahal night-viewing rules + moonlight scoring. Shared by the browser and
// the server. Depends on MoonEngine and SunCalc.
//
// Rules (Archaeological Survey of India, tajmahal.gov.in/night-view.aspx):
//   - the full moon night plus two nights before and two after
//   - closed every Friday and during the month of Ramzan (Ramadan)
//   - 20:00–23:59 in 8 batches of max 50 people, 30 minutes each
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./moon-engine.js'), require('suncalc'));
    else root.TajEngine = factory(root.MoonEngine, root.SunCalc);
})(typeof self !== 'undefined' ? self : this, function (E, SunCalc) {
    'use strict';
    var TAJ = { lat: 27.1751, lon: 78.0421, tz: 'Asia/Kolkata' };
    var DAY = 86400000;

    // Expected Ramadan in India, with a day's margin either side, since the
    // exact start depends on the moon sighting. ASI announces the suspension.
    var RAMADAN = [
        ['2026-02-17', '2026-03-21'],
        ['2027-02-07', '2027-03-11'],
        ['2028-01-27', '2028-02-27'],
        ['2029-01-15', '2029-02-15'],
        ['2030-01-04', '2030-02-05'],
        ['2030-12-24', '2031-01-25']
    ];

    var BATCHES = [20, 20.5, 21, 21.5, 22, 22.5, 23, 23.5];

    function inRamadan(iso) {
        for (var i = 0; i < RAMADAN.length; i++) if (iso >= RAMADAN[i][0] && iso <= RAMADAN[i][1]) return true;
        return false;
    }

    function hhmm(h) {
        var H = Math.floor(h) % 24, M = Math.round((h % 1) * 60);
        var ap = H >= 12 ? 'PM' : 'AM', h12 = H % 12 || 12;
        return h12 + ':' + String(M).padStart(2, '0') + ' ' + ap;
    }

    // Night-viewing status of a local (IST) date:
    // null (not a viewing night), or { status: 'open'|'friday'|'ramadan', offset, fullMoonNight }
    function nightStatus(iso) {
        var from = new Date(new Date(iso + 'T00:00:00Z').getTime() - 20 * DAY);
        var fms = E.fullMoons(from, 2);
        for (var i = 0; i < fms.length; i++) {
            var fmNight = E.nightOf(fms[i], TAJ.tz);
            var diff = Math.round((new Date(iso + 'T12:00:00Z') - new Date(fmNight + 'T12:00:00Z')) / DAY);
            if (Math.abs(diff) <= 2) {
                var status = E.dowOfIso(iso) === 5 ? 'friday' : inRamadan(iso) ? 'ramadan' : 'open';
                return { status: status, offset: diff, fullMoonNight: fmNight };
            }
        }
        return null;
    }

    // Moonlight at the Taj, 0..1: how full the moon is x how high it is.
    // A moon below ~30° is dimmed by haze and still hidden by the garden's
    // trees and walls in its first few degrees, so it counts for less.
    function marbleLight(date) {
        var pos = SunCalc.getMoonPosition(date, TAJ.lat, TAJ.lon);
        var illum = SunCalc.getMoonIllumination(date).fraction;
        var height = pos.altitude <= 0 ? 0 : Math.min(1, pos.altitude / (30 * Math.PI / 180));
        return { light: illum * height, alt: pos.altitude, az: pos.azimuth, illum: illum };
    }

    // Batch rating by the moon's height (degrees above the horizon).
    function levelFor(altDeg) {
        if (altDeg >= 27) return 'best';   // high: lights the Taj well
        if (altDeg >= 15) return 'good';   // climbing
        if (altDeg >= 5) return 'fair';    // low, partly hidden by trees and haze
        return 'poor';                     // not up yet
    }

    // True when the moon is in the southern half of the sky, i.e. behind you
    // as you face the Taj from the gardens (you look north).
    function behindViewer(az) { return Math.abs(az) < Math.PI / 2; }

    function compass(az) {
        var deg = (az * 180 / Math.PI + 180 + 360) % 360; // SunCalc az -> bearing from north
        return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
    }

    // Per-batch scores for a viewing night.
    function batches(iso) {
        var p = iso.split('-').map(Number);
        return BATCHES.map(function (h) {
            var mid = E.zoned(p[0], p[1] - 1, p[2], h + 0.25, TAJ.tz);
            var m = marbleLight(mid);
            var altDeg = m.alt * 180 / Math.PI;
            return {
                start: h, label: hhmm(h) + '–' + hhmm(h + 0.5),
                light: m.light, level: levelFor(altDeg),
                altDeg: Math.round(m.alt * 180 / Math.PI), dir: compass(m.az), behind: behindViewer(m.az), illum: m.illum
            };
        });
    }

    function rateNight(iso) {
        var s = nightStatus(iso);
        if (!s) return { viewing: false };
        var b = batches(iso);
        // The batch to recommend: the first one with the moon high; failing
        // that, the one where it's highest.
        var best = b.filter(function (x) { return x.level === 'best'; })[0] ||
            b.reduce(function (a, x) { return x.light > a.light ? x : a; }, b[0]);
        return { viewing: true, status: s.status, offset: s.offset, fullMoonNight: s.fullMoonNight, batches: b, best: best, level: best.level, illum: b[b.length - 1].illum };
    }

    // Viewing windows from a date: [{ fullMoonNight, nights: [{iso, status, level, best}] }]
    function windows(from, count) {
        return E.fullMoons(new Date(from.getTime() - 3 * DAY), count + 1).map(function (fm) {
            var night = E.nightOf(fm, TAJ.tz);
            var nights = [-2, -1, 0, 1, 2].map(function (o) {
                var iso = E.addDaysIso(night, o);
                var r = rateNight(iso);
                return { iso: iso, offset: o, status: r.status, level: r.level, best: r.best };
            });
            return { fullMoon: fm, fullMoonNight: night, nights: nights };
        }).filter(function (w) { return w.nights[4].iso >= E.isoIn(from, TAJ.tz); }).slice(0, count);
    }

    return {
        TAJ: TAJ, BATCHES: BATCHES, RAMADAN: RAMADAN,
        inRamadan: inRamadan, nightStatus: nightStatus, marbleLight: marbleLight,
        batches: batches, rateNight: rateNight, windows: windows, levelFor: levelFor, hhmm: hhmm
    };
});
