// Tracks clicks on affiliate links (rendered server-side with partner IDs
// already in the URL). Each click sends a GA4 `affiliate_click` event with
// { partner, item, page_path } when analytics is configured.
(function () {
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-aff]');
        if (!a || typeof gtag !== 'function') return;
        gtag('event', 'affiliate_click', {
            partner: a.getAttribute('data-aff'),
            item: a.getAttribute('data-aff-item') || '',
            page_path: location.pathname
        });
    });
})();
