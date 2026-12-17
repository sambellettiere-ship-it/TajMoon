// "Email me when tickets open" signup. Renders into [data-signup]; stays
// hidden unless the server says signups are configured.
(function () {
    function setup(el, i) {
        var id = 'signup-' + i;
        el.innerHTML =
            '<div class="wrap signup"><div>' +
            '<h2>Get an email when night viewing tickets open</h2>' +
            '<p>Only 400 tickets are sold per night, starting 7 days ahead. We\'ll email you before each full moon with the open nights and the best batch times. One email a month; unsubscribe anytime.</p>' +
            '</div><div><form novalidate>' +
            '<label class="sr-only" for="' + id + '-email">Email address</label>' +
            '<input id="' + id + '-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com">' +
            '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp">' +
            '<button type="submit" class="btn">Remind me</button>' +
            '</form><p class="signup-msg" role="status" hidden></p></div></div>';
        var form = el.querySelector('form'), msg = el.querySelector('.signup-msg'), btn = form.querySelector('button');
        var placement = el.getAttribute('data-signup-placement') || 'unknown';
        function show(text, ok) { msg.hidden = false; msg.textContent = text; msg.className = 'signup-msg ' + (ok ? 'ok' : 'warn'); }
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var email = form.email.value.trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show('Please enter a valid email address.', false);
            btn.disabled = true;
            fetch('/api/subscribe', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email, placement: placement, website: form.website.value })
            }).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                form.hidden = true;
                show('You\'re in! We\'ll email you before the next full moon.', true);
                if (typeof gtag === 'function') gtag('event', 'newsletter_signup', { placement: placement });
            }).catch(function () { show('Something went wrong. Please try again in a minute.', false); })
              .then(function () { btn.disabled = false; });
        });
    }
    function init() {
        var els = document.querySelectorAll('[data-signup]');
        if (!els.length) return;
        fetch('/api/subscribe').then(function (r) { return r.json(); }).then(function (s) {
            if (!s || !s.enabled) return;
            els.forEach(function (el, i) { setup(el, i); el.hidden = false; });
        }).catch(function () { });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
