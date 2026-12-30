/* Directory-only enhancements. The HOC cart adapter is separate. */
(function () {
  'use strict';
  var input = document.querySelector('[data-local-search]');
  if (input) {
    var status = document.querySelector('[data-local-search-status]');
    var cards = Array.from(document.querySelectorAll('[data-local-merchant]'));
    input.addEventListener('input', function () {
      var words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      var count = 0;
      cards.forEach(function (card) {
        card.hidden = !words.every(function (w) { return (card.dataset.search || '').includes(w); });
        if (!card.hidden) count++;
      });
      document.querySelectorAll('[data-merchant-group]').forEach(function (group) {
        group.hidden = !group.querySelector('[data-local-merchant]:not([hidden])');
      });
      if (status) status.textContent = count ? count + ' local places match' : 'No shops match. Try a different name or interest.';
    });
  }
  document.querySelectorAll('[data-columbus-action]').forEach(function (a) {
    a.addEventListener('click', function () {
      var parts = (a.dataset.columbusAction || '').split('|');
      if (navigator.sendBeacon && parts.length === 2) navigator.sendBeacon('/api/columbus/handoff', JSON.stringify({slug:parts[0],kind:parts[1]}));
    });
  });
})();
