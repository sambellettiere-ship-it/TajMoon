// Tracks clicks on affiliate links (rendered server-side with partner IDs
// already in the URL). Each click pushes an `affiliate_click` event with
// { partner, item, page_path } to the dataLayer for GTM (and GA4 if set).
(function () {
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-aff]');
        if (!a || !window.track) return;
        track('affiliate_click', {
            partner: a.getAttribute('data-aff'),
            item: a.getAttribute('data-aff-item') || '',
            page_path: location.pathname
        });
    });
})();
