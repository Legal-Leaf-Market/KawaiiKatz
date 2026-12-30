/* Cross-merchant discovery only. Product cards and cart actions remain HOC's. */
(function () {
  'use strict';
  var finder = document.querySelector('[data-gift-finder]');
  if (!finder) return;
  var q = finder.querySelector('[data-gift-query]'), budget = finder.querySelector('[data-gift-budget]');
  var interest = finder.querySelector('[data-gift-interest]'), store = finder.querySelector('[data-gift-store]');
  var status = finder.querySelector('[data-gift-status]'), empty = finder.querySelector('[data-gift-empty]');
  var groups = Array.from(finder.querySelectorAll('[data-gift-section]'));
  var params = new URLSearchParams(location.search);
  q.value = params.get('find') || '';
  budget.value = params.get('budget') || '';
  interest.value = params.get('interest') || '';
  store.value = params.get('store') || '';
  function normalized(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function apply() {
    var tokens = normalized(q.value.trim()).split(/\s+/).filter(Boolean);
    var max = budget.value ? Number(budget.value) : Infinity;
    var filtered = Boolean(q.value.trim() || budget.value || interest.value || store.value);
    var total = 0, merchants = 0, waiting = 0;
    groups.forEach(function (section) {
      var grid = section.querySelector('[data-shop]');
      var relevant = (!interest.value || section.dataset.giftInterestValue === interest.value) &&
          (!store.value || section.dataset.giftStoreValue === store.value);
      var ready = grid.dataset.catalogState === 'ready';
      var failed = grid.dataset.catalogState === 'unavailable';
      if (!ready && !failed && relevant) waiting++;
      var found = 0;
      grid.querySelectorAll('.prod').forEach(function (card) {
        var title = card.querySelector('.prod-t').textContent;
        var name = grid.dataset.name || '';
        var price = Number(card.dataset.productPrice);
        var hit = relevant && price <= max && tokens.every(function (token) { return normalized(title + ' ' + name).includes(token); });
        card.hidden = !hit;
        if (hit) found++;
      });
      section.hidden = !relevant || (ready && !found) || (filtered && failed);
      if (found) { total += found; merchants++; }
    });
    status.textContent = total + ' matching product' + (total === 1 ? '' : 's') + ' from ' + merchants + ' shop' + (merchants === 1 ? '' : 's') + (waiting ? ' · ' + waiting + ' catalogs loading' : '');
    empty.hidden = waiting > 0 || total > 0 || !groups.length;
  }
  function updateUrl() {
    var p = new URLSearchParams();
    if (q.value.trim()) p.set('find', q.value.trim());
    if (budget.value) p.set('budget', budget.value);
    if (interest.value) p.set('interest', interest.value);
    if (store.value) p.set('store', store.value);
    history.replaceState(history.state, '', location.pathname + (p.size ? '?' + p.toString() : ''));
    apply();
  }
  q.addEventListener('input', updateUrl);
  [budget, interest, store].forEach(function (el) { el.addEventListener('change', updateUrl); });
  finder.querySelector('[data-gift-reset]').addEventListener('click', function () {
    q.value = budget.value = interest.value = store.value = ''; updateUrl(); q.focus();
  });
  finder.addEventListener('change', function (e) { if (e.target.matches('[data-v]')) apply(); });
  var observer = new MutationObserver(apply);
  groups.forEach(function (section) { observer.observe(section.querySelector('[data-shop]'), { childList: true, subtree: true, attributes: true, attributeFilter: ['data-catalog-state', 'data-product-price'] }); });
  apply();
})();
