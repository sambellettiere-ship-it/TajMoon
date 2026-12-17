// Small page-wide behaviours: header state on scroll.
(function () {
    var header = document.querySelector('[data-header]');
    if (!header) return;
    var on = false;
    function check() {
        var s = window.scrollY > 24;
        if (s !== on) { on = s; header.classList.toggle('is-scrolled', s); }
    }
    window.addEventListener('scroll', check, { passive: true });
    check();
})();
