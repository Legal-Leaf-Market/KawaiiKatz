# Kawaii Katz: Columbus commerce

This is a family-curated presentation of existing Heart of Columbus merchants, not a parallel commerce system.

- Directory: HOC's published directory index and listing actions. The local allowlist is in lib/columbus.ts.
- Catalogs: the existing HOC shop API, plus its dated public snapshots. lib/columbus-commerce.ts filters to in-stock, photographed family-oriented picks. Saved catalogs link directly to the merchant, rather than asserting live cart stock.
- Cart: public/columbus-engine/cart.js is the existing HOC public/js/cart.js from upstream cd226f01ab8d8b6f45705bf8e4f4131d49a15392, adapted for scoped storage, local API endpoints, local cart launcher, and local wording. Preserve upstream handoff, grouped checkout, stock verification, pickup and variant behavior when refreshing it.
- The local cart is separate from the affiliate cart and HOC's root-domain cart; checkout is completed independently at each merchant. No payment, order management or inventory is implemented here.
- Direct shop, order, booking and gift-card links are read from HOC listing actions. Merchants without digital commerce have visit/contact options rather than fabricated catalogues.
- Tests: npm run check; inspect /columbus and /columbus/shop/the-castle-games; add items from multiple merchants, verify quantity persistence and pickup grouping, clear test cart. Do not place orders in tests.
The storefront renders at request time to avoid caching an empty HOC response during Netlify builds. The dated lib/columbus-fallback.json is generated exclusively from HOC public data and is used only during a directory/listing retrieval failure. Refresh it with node scripts/refresh-columbus-snapshot.mjs; prices, product stock and checkout still come from HOC at runtime.
