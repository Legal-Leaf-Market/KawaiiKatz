import type { Metadata } from 'next'
import StorefrontChrome from '../StorefrontChrome'
import { CatalogGrid, MerchantActions } from '../Merchant'
import { localDirectory, merchantInfo } from '@/lib/columbus-commerce'
import { SITE_URL } from '@/lib/site'

const title = 'Shop Columbus gifts and games'
const description = 'Find gifts, trading cards, treats and more from real Columbus, Indiana shops. Filter local products by interest and budget.'
export const metadata: Metadata = {
  title, description, alternates: { canonical: '/columbus/products' },
  openGraph: { title, description, url: SITE_URL + '/columbus/products' },
}
// Do not freeze a missing build-time HOC response into a static storefront.
export const revalidate = 0

export default async function ProductsPage() {
  const base = await localDirectory()
  const groups = await Promise.all(base.map(async group => ({
    ...group, places: await Promise.all(group.places.map(merchantInfo)),
  })))
  const all = groups.flatMap(g => g.places.filter(p => p.catalog).map(p => ({ ...p, interest: g.id })))
  return <StorefrontChrome>
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 py-6" data-gift-finder>
      <a href="/columbus" className="local-action">Back to Columbus</a>
      <section className="local-gift-hero mt-4">
        <p className="font-bold text-[#745e79]">The local gift finder</p>
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl leading-tight">Find something they'll love.</h1>
        <p className="mt-3 max-w-[65ch]">Browse pictured products from participating Columbus shops in one place. Search by item or store, choose a budget, then add your favorites to the local cart.</p>
      </section>
      <section className="local-finder-controls" aria-label="Filter local products">
        <label className="local-field local-search-field"><span>Search gifts</span><input type="search" data-gift-query placeholder="Pokémon, cookies, bike, school…" /></label>
        <label className="local-field"><span>Budget</span><select data-gift-budget><option value="">Any price</option><option value="10">Up to $10</option><option value="25">Up to $25</option><option value="50">Up to $50</option><option value="100">Up to $100</option></select></label>
        <label className="local-field"><span>Interest</span><select data-gift-interest><option value="">All interests</option>{groups.filter(g => all.some(p => p.interest === g.id)).map(g => <option value={g.id} key={g.id}>{g.title}</option>)}</select></label>
        <label className="local-field"><span>Shop</span><select data-gift-store><option value="">All shops</option>{all.map(p => <option value={p.s} key={p.s}>{p.n}</option>)}</select></label>
        <button type="button" className="local-action" data-gift-reset>Reset</button>
        <p role="status" data-gift-status className="local-finder-status">Loading products from local shops…</p>
      </section>
      <p className="local-no-matches" data-gift-empty hidden>No pictured products match those filters. Try a broader search or <a href="/columbus#shops">explore the individual shops</a>.</p>
      {all.map(p => <section key={p.s} data-gift-section data-gift-interest-value={p.interest} data-gift-store-value={p.s} className="local-shelf bg-white rounded-[24px] border-2 border-[#e6dcff] p-4 sm:p-6 mt-4">
        <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
          <div><h2 className="font-display font-extrabold text-2xl">{p.n}</h2><p className="text-sm">{p.y} · {p.a}</p></div>
          <a href={'/columbus/shop/' + p.s} className="local-action">Visit shop page</a>
        </div>
        <CatalogGrid place={p} full discover />
        <MerchantActions place={p} compact />
      </section>)}
      {!all.length && <p className="local-no-matches">Catalogs are temporarily unavailable. <a href="/columbus#shops">Browse shops directly</a>.</p>}
      <section className="rounded-3xl bg-[#e6dcff] p-6 mt-8">
        <h2 className="font-display font-extrabold text-2xl">The perfect gift might not be on a shelf.</h2>
        <p className="mt-2">Look for gift cards, play spaces, lessons and food orders in the full local directory.</p>
        <a href="/columbus#shops" className="local-action local-primary mt-4">Find a local experience</a>
      </section>
    </main>
  </StorefrontChrome>
}
