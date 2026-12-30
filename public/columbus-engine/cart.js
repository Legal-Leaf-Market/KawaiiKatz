// Heart of Columbus cart engine, upstream cd226f01ab8d8b6f45705bf8e4f4131d49a15392. Local storefront adapter: scoped storage, curated API, cart launcher.
// Shop local online, pick up around town: live catalogs from Columbus shops
// that sell on their own Shopify, WooCommerce or Squarespace stores, one cart
// across all of them, and a handoff to each shop's own checkout. Heart of
// Columbus never takes payment or an order: every shop checks the shopper out
// on its own site. Pattern ported from KawaiiKatz and Herbal Leaf Market.
//
// How each engine is handed the cart (mirrors src/commerce-core.mjs):
//   Shopify      one cart permalink carries every line, plus `note` (the
//                order note, "Pickup, please" when the shopper picks up) and
//                `ref` (Shopify's own conversion tracking).
//   WooCommerce  ?add-to-cart= takes ONE line per request. One tap opens a
//                tab on their store and walks it through every line, then
//                leaves it on their store with the cart filled. The links
//                stay listed in case a slow page skipped one.
//   Squarespace  no cart link exists, so its lines are a shopping list:
//                checkout opens each product page on their site.
(function () {
  'use strict'; if (!document.querySelector('[data-local-storefront]')) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return '$' + Number(n || 0).toFixed(2); };
  var food = document.body.classList.contains('focus-food');
  var KEY = 'hoc.kawaii.cart.v1', PICK = 'hoc.kawaii.pickup.v1';
  var load = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  var save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  var read = function () { return load(KEY, []); };
  var write = function (v) { save(KEY, v); paint(); };
  var REF = 'heartofcolumbus';
  var WOO_STEP_MS = 4000;

  var bare = function (o) { return String(o || '').replace(/\/+$/, ''); };
  // ---------- Handoff URLs ----------
  // Order tracking (docs/order-tracking.md): every handoff carries our UTM
  // tag and a visit id. Shopify also keeps the id on the order as a cart
  // attribute (hoc_click); WooCommerce records the UTM fields itself.
  function visitId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function utm(campaign, click) { return 'utm_source=' + REF + '&utm_medium=referral&utm_campaign=' + campaign + (click ? '&utm_content=' + click : ''); }
  function tag(u, campaign, click) { return u + (u.indexOf('?') === -1 ? '?' : '&') + utm(campaign, click); }
  function beacon(slug, kind, extra) {
    try { if (navigator.sendBeacon) navigator.sendBeacon('/api/columbus/handoff', JSON.stringify(Object.assign({ slug: slug, kind: kind }, extra || {}))); } catch (x) { /* best effort */ }
  }
  function shopifyUrl(origin, lines, pickup, click) {
    origin = bare(origin);
    var parts = lines.filter(function (l) { return l.available !== false && l.variantId; }).map(function (l) { return encodeURIComponent(l.variantId) + ':' + l.qty; });
    var q = (pickup ? 'note=' + encodeURIComponent('Pickup, please. Sent from Heart of Columbus.') + '&' : '') + 'ref=' + REF + (click ? '&attributes%5Bhoc_click%5D=' + click + '&' + utm('cart', click) : '');
    return (parts.length ? origin + '/cart/' + parts.join(',') : origin + '/cart') + '?' + q;
  }
  // Kawaii Katz's /cart: one i=<productId>~<variantId>~<qty> per line
  // (src/commerce-core.mjs kawaiiKatzCartUrl is the server twin; a test keeps them alike).
  function kawaiiKatzUrl(origin, lines) {
    var qs = lines.filter(function (l) { return l.productId && l.qty > 0; }).map(function (l) {
      return 'i=' + encodeURIComponent(l.productId + '~' + (l.variantId || '') + '~' + Math.min(99, Math.floor(l.qty)));
    });
    return bare(origin) + '/cart' + (qs.length ? '?' + qs.join('&') : '');
  }
  function wooUrls(origin, lines) {
    origin = bare(origin);
    return lines.filter(function (l) { return l.available !== false && l.productId && !l.pick; }).map(function (l) {
      return l.add ? origin + '/?' + l.add + '&quantity=' + l.qty : origin + '/?add-to-cart=' + encodeURIComponent(l.variantId || l.productId) + '&quantity=' + l.qty;
    });
  }
  // One tab, walked through every add link. A tab we opened may be sent to
  // another address by us; each step is a normal visit to their store, so
  // their cart cookie is theirs and stays with the shopper.
  function fillWoo(urls, onStep, onDone, tab) {
    var w = tab || window.open(urls[0], '_blank');
    if (!w) { onDone(false); return; }
    if (tab) { try { w.location.href = urls[0]; } catch (e) { onDone(false); return; } }
    var i = 0;
    onStep(0);
    (function next() {
      i++;
      if (i >= urls.length) { setTimeout(function () { onDone(true); }, WOO_STEP_MS); return; }
      setTimeout(function () {
        try { w.location.href = urls[i]; onStep(i); next(); } catch (e) { onDone(false); }
      }, WOO_STEP_MS);
    })();
  }
  // Every pickup stop, in cart order, as one Google Maps route (no key needed).
  function routeUrl(stops) {
    var a = stops.map(function (s) { return s + ', Columbus, IN'; });
    if (!a.length) return '';
    var u = 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + encodeURIComponent(a[a.length - 1]);
    if (a.length > 1) u += '&waypoints=' + encodeURIComponent(a.slice(0, -1).join('|'));
    return u;
  }

  // ---------- Drawer ----------
  var drawer = document.createElement('div');
  drawer.className = 'cart-drawer hoc-local-cart';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-label', 'Your local cart'); drawer.setAttribute('aria-modal','true');
  drawer.hidden = true;
  document.body.appendChild(drawer);
  var fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'cart-fab hoc-local-fab';
  fab.hidden = true;
  fab.innerHTML = '<span aria-hidden="true">🛍️</span> Cart <b data-cart-n>0</b>';
  fab.addEventListener('click', function () { drawer.hidden = false; renderDrawer(); });
  document.body.appendChild(fab); $$('[data-open-local-cart]').forEach(function(b){b.addEventListener('click',function(){drawer.hidden=false;renderDrawer();});}); document.addEventListener('keydown',function(e){if(e.key==='Escape')drawer.hidden=true;});

  function groups(cart) {
    var g = {}, order = [];
    cart.forEach(function (l) { if (!g[l.slug]) { g[l.slug] = []; order.push(l.slug); } g[l.slug].push(l); });
    return { by: g, order: order };
  }
  function pickupOn(slug, first) {
    var p = load(PICK, {});
    return slug in p ? !!p[slug] : !!first.address;
  }
  function openLabel(first) {
    if (!first.hours || !window.HoCOpen) return '';
    var st = window.HoCOpen(first.hours);
    return st ? '<em class="' + (st.open ? 'ta-open' : 'ta-closed') + '">' + esc(st.label) + '</em>' : '';
  }
  function checkoutLabel(first, n) {
    if (first.platform === 'kawaiikatz') return 'Go to my ' + esc(first.store) + ' cart ↗';
    if (first.buyOnSite) return n > 1 ? 'Open their product pages ↗' : 'Buy it on their site ↗';
    if (first.platform === 'woocommerce' && n > 1) return 'Fill their cart and check out ↗';
    return 'Check out at ' + esc(first.store) + ' ↗';
  }
  function renderDrawer() {
    var cart = read();
    var G = groups(cart);
    var stops = [];
    var html = '<div class="cd-head"><h2>Your local cart</h2><button type="button" class="cd-x" data-cd-close aria-label="Close">✕</button></div>';
    html += '<p class="cd-note cd-alert" data-cd-note hidden></p>';
    if (!cart.length) html += '<p class="cd-empty">Your cart is empty. ' + (food ? 'Browse products in Columbus Food to add something.' : 'Choose products from the local shelves.') + '</p>';
    else {
      var items = cart.reduce(function (a, l) { return a + l.qty; }, 0);
      html += '<p class="cd-summary"><b>' + items + '</b> item' + (items === 1 ? '' : 's') + ' from <b>' + G.order.length + '</b> local shop' + (G.order.length === 1 ? '' : 's') + '. Each shop checks you out on its own site.</p>';
    }
    G.order.forEach(function (slug) {
      var lines = G.by[slug], first = lines[0];
      var sub = lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
      var pick = pickupOn(slug, first);
      if (pick && first.address) stops.push(first.address);
      html += '<section class="cd-store"><div class="cd-store-h"><h3>' + esc(first.store) + '</h3>' + openLabel(first) + '</div>';
      if (first.address) {
        html += '<label class="cd-pick"><input type="checkbox" data-pick="' + esc(slug) + '"' + (pick ? ' checked' : '') + '> <span>Pick up at <b>' + esc(first.address) + '</b></span></label>';
      }
      html += lines.map(function (l, i) {
        return '<div class="cd-line">' + (l.image ? '<img src="' + esc(l.image) + '" alt="" loading="lazy">' : '<span class="cd-ph">🛍️</span>') +
          '<div><strong>' + esc(l.title) + '</strong>' + (l.variant ? '<small>' + esc(l.variant) + '</small>' : '') + '<small>' + money(l.price) + '</small></div>' +
          '<div class="cd-qty"><button type="button" data-q="-1" data-slug="' + esc(slug) + '" data-i="' + i + '" aria-label="One less">−</button><span>' + l.qty + '</span><button type="button" data-q="1" data-slug="' + esc(slug) + '" data-i="' + i + '" aria-label="One more">+</button></div></div>';
      }).join('') +
        '<p class="cd-sub">Subtotal at ' + esc(first.store) + ': <b>' + money(sub) + '</b> <small>before their tax and fees</small></p>' +
        '<button type="button" class="btn cd-go" data-checkout="' + esc(slug) + '">' + checkoutLabel(first, lines.length) + '</button>' +
        (first.buyOnSite ? '<p class="cd-note">This shop’s website has no cart link, so your list opens their product pages to buy there.</p>'
          : pick ? '<p class="cd-note">Choose in-store pickup at their checkout' + (first.platform === 'shopify' ? '; your order note asks for pickup.' : '.') + '</p>' : '') +
        (first.platform === 'kawaiikatz' ? '<p class="cd-note">' + esc(first.store) + ' gathers finds from independent shops. Its cart sorts your items by the shop that sells each one, and each shop checks you out on its own site.</p>' : '') +
        (first.platform === 'woocommerce' && lines.length > 1 ? '<p class="cd-note">Their store adds one item per visit, so one tap opens their store and adds each item in turn. Keep that tab open until it finishes.</p>' : '') +
        '<div class="cd-status" data-status="' + esc(slug) + '" aria-live="polite"></div><div class="cd-more" data-more="' + esc(slug) + '"></div>' +
        '</section>';
    });
    if (stops.length) {
      html += '<a class="btn btn-ghost cd-route" href="' + esc(routeUrl(stops)) + '" target="_blank" rel="noopener">📍 Route my pickups (' + stops.length + ' stop' + (stops.length === 1 ? '' : 's') + ') ↗</a>';
    }
    if (cart.length) html += '<p class="cd-fine">You pay each shop directly on its own website, with no app fee and no markup. Heart of Columbus never sees your payment. Prices are the shop’s own and can change.</p><button type="button" class="cd-clear" data-cd-clear>Clear cart</button>';
    drawer.innerHTML = '<div class="cd-panel">' + html + '</div>';
  }
  drawer.addEventListener('change', function (e) {
    var p = e.target.closest('[data-pick]');
    if (!p) return;
    var m = load(PICK, {});
    m[p.getAttribute('data-pick')] = p.checked;
    save(PICK, m);
    renderDrawer();
  });
  drawer.addEventListener('click', function (e) {
    if (e.target === drawer || e.target.closest('[data-cd-close]')) { drawer.hidden = true; return; }
    if (e.target.closest('[data-cd-clear]')) { write([]); renderDrawer(); return; }
    var q = e.target.closest('[data-q]');
    if (q) {
      var cart = read(), lines = groups(cart).by[q.dataset.slug], l = lines[Number(q.dataset.i)];
      l.qty += Number(q.dataset.q);
      write(cart.filter(function (x) { return x.qty > 0; }));
      renderDrawer();
      return;
    }
    var co = e.target.closest('[data-checkout]');
    if (!co) return;
    var slug = co.dataset.checkout, ls = groups(read()).by[slug], first = ls[0];
    var status = $('[data-status="' + slug + '"]', drawer), more = $('[data-more="' + slug + '"]', drawer);
    if (first.buyOnSite) {
      beacon(slug, 'cart', { items: ls.reduce(function (a, l) { return a + l.qty; }, 0), total: ls.reduce(function (a, l) { return a + l.price * l.qty; }, 0) });
      window.open(tag(first.url, 'cart'), '_blank', 'noopener');
      more.innerHTML = ls.slice(1).map(function (l) { return '<a class="pill" href="' + esc(tag(l.url, 'cart')) + '" target="_blank" rel="noopener">Open ' + esc(l.title) + ' ↗</a>'; }).join('');
      return;
    }
    // Kawaii Katz's own cart page reads stock from its live catalogue, so the
    // cart goes straight there, opened on this tap.
    if (first.platform === 'kawaiikatz') { handOff(slug, ls, first, null, co, status, more); return; }
    // In stock only (owner's rule): ask the store, this minute, before its
    // checkout opens. The tab opens now, on the tap, so the browser allows it,
    // and goes to the store once the answer is back.
    var tab = window.open('about:blank', '_blank');
    if (tab) { try { tab.opener = null; tab.document.title = 'Checking stock…'; } catch (x) { /* fine */ } }
    co.disabled = true;
    status.textContent = 'Checking stock at ' + first.store + '…';
    checkStock(slug, ls).then(function (sold) {
      co.disabled = false;
      var gone = ls.filter(function (l) { return sold.indexOf(String(l.variantId)) !== -1; });
      if (gone.length) {
        write(read().filter(function (x) { return !(x.slug === slug && sold.indexOf(String(x.variantId)) !== -1); }));
        renderDrawer();
        ls = groups(read()).by[slug] || [];
        status = $('[data-status="' + slug + '"]', drawer) || status;
        more = $('[data-more="' + slug + '"]', drawer) || more;
        co = $('[data-checkout="' + slug + '"]', drawer) || co;
        var msg = 'Sold out at ' + first.store + ' just now, so we took it out of your cart: ' + gone.map(function (l) { return l.title; }).join(', ') + '.';
        if (!ls.length) { if (tab) tab.close(); var box = $('[data-cd-note]', drawer); if (box) { box.textContent = msg; box.hidden = false; } return; }
        status.textContent = msg;
      } else status.textContent = '';
      handOff(slug, ls, first, tab, co, status, more);
    });
  });
  // Sold-out lines, read from the store by /api/stock. A slow or failed
  // answer counts as none sold out: the store's own checkout still decides.
  function checkStock(slug, ls) {
    var done = false;
    return new Promise(function (ok) {
      setTimeout(function () { if (!done) { done = true; ok([]); } }, 7000);
      fetch('/api/columbus/stock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: slug, lines: ls.map(function (l) { return { productId: l.productId, variantId: l.variantId, url: l.url }; }) }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!done) { done = true; ok((j && j.sold || []).map(String)); } })
        .catch(function () { if (!done) { done = true; ok([]); } });
    });
  }
  function handOff(slug, ls, first, tab, co, status, more) {
    var go = function (u) { if (tab) tab.location.href = u; else window.open(u, '_blank', 'noopener'); };
    var click = visitId();
    beacon(slug, 'cart', { click: click, ids: ls.map(function (l) { return String(l.variantId || l.productId); }), items: ls.reduce(function (a, l) { return a + l.qty; }, 0), total: ls.reduce(function (a, l) { return a + l.price * l.qty; }, 0) });
    if (first.platform === 'kawaiikatz') { go(tag(kawaiiKatzUrl(first.origin, ls), 'cart', click)); return; }
    if (first.platform === 'shopify') { go(shopifyUrl(first.origin, ls, pickupOn(slug, first), click)); return; }
    var urls = wooUrls(first.origin, ls);
    // WooCommerce's order attribution reads the UTM fields from the first page
    // of the visit, so only the first add link carries them.
    if (urls.length) urls[0] = tag(urls[0], 'cart', click);
    var listed = function () {
      more.innerHTML = urls.map(function (u, i) { return '<a class="pill" href="' + esc(u) + '" target="_blank" rel="noopener">Add ' + esc(ls[i].title) + (ls[i].variant ? ' (' + esc(ls[i].variant) + ')' : '') + ' ↗</a>'; }).join('');
    };
    if (urls.length < 2) { go(urls[0]); return; }
    co.disabled = true;
    fillWoo(urls, function (i) {
      status.textContent = 'Adding ' + (i + 1) + ' of ' + urls.length + ' to their cart…';
    }, function (ok) {
      co.disabled = false;
      status.textContent = ok ? 'Done. Their tab has your items: open their cart there to check out. If one is missing, add it below.'
        : 'Your browser blocked the new tab. Add each item below instead.';
      listed();
    }, tab);
  }
  function paint() {
    var n = read().reduce(function (a, l) { return a + l.qty; }, 0);
    fab.hidden = !n;
    $('[data-cart-n]', fab).textContent = n; $$('[data-local-cart-count]').forEach(function(el){el.textContent=n;});
  }
  paint();

  // ---------- Live catalog on a business page / the order page ----------
  function firstLive(item) { return Math.max(0, item.variants.findIndex(function (v) { return v.available; })); }
  function add(store, item, vi) {
    var v = item.variants[vi] || item.variants[0];
    var cart = read();
    var key = store.slug + '|' + item.id + '|' + v.id;
    var hit = cart.find(function (l) { return l.key === key; });
    if (hit) hit.qty++;
    else cart.push({
      key: key, slug: store.slug, store: store.name, platform: store.platform, origin: store.origin,
      address: store.address, hours: store.hours, buyOnSite: !!item.buyOnSite, url: item.url,
      productId: item.id.slice(1), variantId: v.id, add: v.add || '', title: item.title, variant: v.title,
      price: v.price, image: item.image, available: v.available, qty: 1,
    });
    write(cart);
  }
  // A store's grid loads as it nears the screen, so a page of many stores
  // (/order/ has 18) fetches the first ones first instead of all at once.
  function whenNear(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    }, { rootMargin: '900px 0px' });
    io.observe(el);
  }
  $$('[data-shop]').forEach(function (box) { if ('discover' in box.dataset) loadShop(box); else whenNear(box, function () { loadShop(box); }); });
  function loadShop(box) {
    var slug = box.dataset.shop, name = box.dataset.name, limit = Number(box.dataset.limit || 48);
    var full = 'fullCatalog' in box.dataset;
    var hours = null;
    try { hours = JSON.parse(box.dataset.hours || 'null'); } catch (e) { hours = null; }
    // A live store answers through /api/shop (?top asks for only the grid's
    // items and the counts). A shop the daily crawl saved (data-snap) is read
    // from its static file, and a live store that doesn't answer falls back
    // to that file.
    var snap = function () { return fetch('/catalogs/' + encodeURIComponent(slug) + '.json').then(function (r) { return r.ok ? r.json() : { ok: false }; }).then(function (d) { if (d.ok) d.saved = d.checked; return d; }); };
    var live = function () { return fetch('/api/columbus/shop?slug=' + encodeURIComponent(slug) + (full ? '' : '&top=' + limit)).then(function (r) { return r.json(); }); };
    var src = 'live' in box.dataset ? live().catch(function () { return { ok: false }; }).then(function (d) { return d.ok || !box.dataset.snap ? d : snap(); }) : snap();
    src.then(function (d) {
      if (!d.ok) { box.dataset.catalogState = 'unavailable'; box.innerHTML = '<p class="muted">' + esc(d.error || 'Their store did not answer.') + '</p>'; return; }
      var store = { slug: slug, name: name, platform: d.platform, origin: d.origin, address: box.dataset.address || '', hours: hours };
      // Pristine and in stock only (owner's rule): a product that is sold out or
      // has no photo in the shop's own catalog stays off the grid. The link
      // below still reaches every item on the shop's own site. The server
      // applies the same rule for ?top; filtering again keeps an older cached
      // answer (the whole catalog) right.
      var items = d.items.filter(function (i) { return i.available && i.image; }); if (!items.length) { box.dataset.catalogState = 'unavailable'; box.innerHTML = '<p class="muted">No pictured family picks available right now. Use the merchant links below.</p>'; return; }
      var stockN = d.stock != null ? d.stock : d.items.filter(function (i) { return i.available; }).length;
      var picturedN = d.pictured != null ? d.pictured : items.length;
      var unseen = stockN - picturedN;
      var shown = full ? items.length : limit;
      box.innerHTML = '<p class="shop-count">' + stockN + ' pictured picks at ' + esc(name) + '’s own store</p>' + (d.saved ? '<p class="snap-note">Saved from their website on ' + esc(new Date(d.saved + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' })) + '. Their site has the final word on price and stock.</p>' : '') + (full && !('discover' in box.dataset) && items.length ? '<div class="focus-filter focus-product-filter"><label class="focus-field"><span>Search products</span><input type="search" data-product-filter placeholder="Search this product list"></label><label class="focus-field"><span>Sort products</span><select data-product-sort><option value="">Best match</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="az">A to Z</option></select></label></div><p class="focus-count" role="status" data-product-count></p>' : '') + '<div class="prod-grid">' + items.slice(0, shown).map(function (it, idx) {
        var fl = firstLive(it);
        return '<article class="prod" data-product-price="' + Number(it.variants[fl].price) + '"><img src="' + esc(it.image) + '" alt="" loading="lazy">' +
          '<div class="prod-b"><a href="' + esc(it.url) + '" target="_blank" rel="noopener" class="prod-t">' + esc(it.title) + '</a><p class="prod-p">' + money(it.variants[fl].price) + '</p>' +
          (it.variants.length > 1 ? '<select data-v="' + idx + '" aria-label="Option">' + it.variants.map(function (v, vi) { return '<option value="' + vi + '"' + (v.available ? (vi === fl ? ' selected' : '') : ' disabled') + '>' + esc(v.title || 'Option ' + (vi + 1)) + (v.available ? '' : ' (sold out)') + ' · ' + money(v.price) + '</option>'; }).join('') + '</select>' : '') +
          // A variable product whose options we could not read is chosen on
          // their site: an add link without the options adds nothing there.
          (it.pick ? '<a class="btn btn-sm btn-ghost" href="' + esc(it.url) + '" target="_blank" rel="noopener">Choose options ↗</a>'
            : '<button type="button" class="btn btn-sm" data-add="' + idx + '">' + (it.buyOnSite ? 'Add to my list' : 'Add to cart') + '</button>') + '</div></article>';
      }).join('') + '</div>' + (picturedN > shown || unseen ? '<a class="btn btn-ghost" href="' + esc(d.origin) + '" target="_blank" rel="noopener">Visit their full shop ↗</a>' : '');
      var filter = $('[data-product-filter]', box);
      if (filter) {
        var grid = $('.prod-grid', box);
        var cards = Array.from(grid.children, function (node, index) {
          return { node: node, index: index, title: $('.prod-t', node).textContent.toLowerCase(), price: Number(items[index].price) };
        });
        var count = $('[data-product-count]', box);
        var sort = $('[data-product-sort]', box);
        function searchProducts() {
          var query = filter.value.toLowerCase().trim();
          var tokens = query.split(/\s+/).filter(Boolean);
          var matches = cards.filter(function (card) {
            card.node.hidden = !tokens.every(function (token) { return card.title.includes(token); });
            return !card.node.hidden;
          });
          matches.sort(function (a, b) {
            if (sort.value === 'low') return a.price - b.price || a.index - b.index;
            if (sort.value === 'high') return b.price - a.price || a.index - b.index;
            if (sort.value === 'az') return a.title.localeCompare(b.title);
            function score(card) {
              return card.title === query ? 2 : card.title.startsWith(query) ? 1 : 0;
            }
            return score(b) - score(a) || a.index - b.index;
          });
          var cursor = grid.firstElementChild;
          matches.forEach(function (card) {
            while (cursor?.hidden) cursor = cursor.nextElementSibling;
            if (card.node === cursor) cursor = cursor.nextElementSibling;
            else grid.insertBefore(card.node, cursor);
          });
          count.textContent = matches.length + (matches.length === 1 ? ' product' : ' products');
        }
        filter.addEventListener('input', searchProducts);
        sort.addEventListener('change', searchProducts);
        searchProducts();
      }
      box.addEventListener('change', function (e) { var sel = e.target.closest('[data-v]'); if (!sel) return; var item = items[Number(sel.dataset.v)], variant = item.variants[Number(sel.value)], card = sel.closest('.prod'); if (!variant || !card) return; card.dataset.productPrice = variant.price; $('.prod-p', card).textContent = money(variant.price); });
      box.dataset.catalogState = 'ready';
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-add]');
        if (!b) return;
        var i = Number(b.dataset.add), sel = $('[data-v="' + i + '"]', box), it = items[i];
        add(store, it, sel ? Number(sel.value) : firstLive(it));
        var label = b.textContent;
        b.textContent = 'Added ✓';
        setTimeout(function () { b.textContent = label; }, 1400);
      });
    }).catch(function () { box.dataset.catalogState = 'unavailable'; box.innerHTML = '<p class="muted">Their store did not answer. Try their website.</p>'; });
  }

  // ---------- A restaurant's saved menu (/b/<slug>/#menu) ----------
  $$('[data-menu]').forEach(function (box) {
    whenNear(box, function () {
      fetch('/catalogs/' + encodeURIComponent(box.dataset.menu) + '.json').then(function (r) { return r.json(); }).then(function (d) {
        if (!d.ok || !d.items.length) throw 0;
        var secs = [], by = {};
        d.items.forEach(function (i) { var k = i.type || 'Menu'; if (!by[k]) { by[k] = []; secs.push(k); } by[k].push(i); });
        box.innerHTML = secs.map(function (k) {
          return (secs.length > 1 ? '<h3 class="menu-sec">' + esc(k) + '</h3>' : '') + '<ul class="menu-rows">' + by[k].map(function (i) {
            return '<li><a href="' + esc(i.url) + '" target="_blank" rel="noopener">' + esc(i.title) + '</a><b>' + money(i.price) + '</b></li>';
          }).join('') + '</ul>';
        }).join('') + (box.dataset.order ? '<p><a class="btn" href="' + esc(box.dataset.order) + '" target="_blank" rel="noopener">' + esc(box.dataset.orderLabel || 'Their website') + ' ↗</a></p>' : '');
      }).catch(function () { box.innerHTML = '<p class="muted">Their menu is on their own website.</p>'; });
    });
  });
})();
