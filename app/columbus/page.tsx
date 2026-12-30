import type { Metadata } from 'next'
import { CatMark, PandaMark } from '@/components/BrandMark'
import JsonLd from '@/components/JsonLd'
import { pageNode } from '@/lib/schema'
import { SITE_URL } from '@/lib/site'
import { HOC_BROWSE } from '@/lib/columbus'
import { localDirectory, merchantInfo } from '@/lib/columbus-commerce'
import StorefrontChrome from './StorefrontChrome'
import { CatalogShelf, MerchantCard } from './Merchant'

const TITLE = 'Kawaii Katz: Columbus'
const DESC = 'Shop local games, trading cards, creative gifts, treats and family outings in Columbus, Indiana. Real Heart of Columbus product catalogs and direct merchant checkout.'
export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: '/columbus' },
  openGraph: { title: TITLE, description: DESC, url: SITE_URL + '/columbus', type: 'website' },
}
// Render at request time; explicit HOC fetch revalidation still caches upstream data.
export const revalidate = 0

export default async function ColumbusPage() {
  const base = await localDirectory()
  const shelves = await Promise.all(base.map(async shelf => ({
    ...shelf, places: await Promise.all(shelf.places.map(merchantInfo)),
  })))
  const places = shelves.flatMap(s => s.places)
  const live = places.filter(p => p.catalog)
  return <StorefrontChrome>
    <JsonLd nodes={[pageNode({ path: '/columbus', name: TITLE, description: DESC })]} />
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 py-5 sm:py-8">
      <section className="rounded-[30px] border-[3px] border-[#ffb199] bg-gradient-to-br from-[#ffe6d9] via-[#fff0f5] to-[#bfe3ea] p-5 sm:p-9 flex items-center gap-5 shadow-[0_8px_24px_rgba(255,138,101,.16)]">
        <div className="min-w-0 flex-1">
          <p className="font-display font-extrabold text-[#6d596d] text-base">Shop local in Columbus, Indiana</p>
          <h1 className="font-display font-extrabold leading-[1.05] text-[35px] sm:text-[58px] mt-1">Kawaii Katz: Columbus</h1>
          <p className="font-display text-[23px] sm:text-[29px] font-bold mt-2">Little finds. Big hometown love.</p>
          <p className="text-base sm:text-lg leading-relaxed max-w-[65ch] mt-2">Shop real local gifts, games, treats and family experiences. Fill one local cart, then check out directly with the shop.</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <a href="/columbus/products" className="local-action local-primary">Shop all gifts</a>
            <a href="#shop" className="local-action">Browse shelves</a>
            <a href="#shops" className="local-action">Find a local shop ({places.length})</a>
          </div>
        </div>
        <div aria-hidden="true" className="hidden sm:flex items-end -space-x-2 shrink-0"><CatMark size={120} className="-rotate-6 drop-shadow-lg" /><PandaMark size={115} className="rotate-6 drop-shadow-lg" /></div>
      </section>

      <section className="local-discovery mt-5">
        <form action="/columbus/products" className="local-home-search">
          <label htmlFor="gift-search" className="font-display font-extrabold text-2xl">What are you shopping for?</label>
          <div className="flex gap-2 flex-wrap sm:flex-nowrap"><input id="gift-search" className="local-search-input" name="find" type="search" placeholder="Search games, treats, gifts and shops" /><button className="local-action local-primary" type="submit">Find local gifts</button></div>
          <div className="flex gap-2 flex-wrap"><a href="/columbus/products?budget=10" className="local-action">Under $10</a><a href="/columbus/products?budget=25" className="local-action">Under $25</a><a href="/columbus/products?budget=50" className="local-action">Under $50</a><a href="/columbus#experiences" className="local-action">Give an experience</a></div>
        </form>
        <div className="local-interest-tiles">
          {shelves.map(s => <a key={s.id} href={'#' + s.id} style={{ backgroundColor: s.color }} className="local-interest"><span aria-hidden="true">{s.symbol}</span><strong>{s.title}</strong><small>{s.places.length} local places</small></a>)}
        </div>
      </section>
      {live.length > 0 && <section id="shop" className="mt-8 scroll-mt-28">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl">Shop the local shelves</h2>
            <p className="mt-1 max-w-[75ch] text-base text-[#685b6a]">Explore a family-oriented selection of real, pictured products from HOC catalogs. Prices and inventory come from the shops themselves.</p>
          </div>
          <a href="/columbus/products" className="local-action local-primary">Search all products</a>
        </div>
        <nav className="flex flex-wrap gap-2 mt-4" aria-label="Product shelves">
          {live.map(p => <a key={p.s} href={'#shop-' + p.s} className="local-action">{p.n}</a>)}
        </nav>
        {live.map(p => <CatalogShelf key={p.s} place={p} />)}
      </section>}

      <section id="shops" className="mt-10 scroll-mt-28">
        <div className="rounded-[24px] p-5 sm:p-7 bg-[#e6dcff] border-2 border-white">
          <h2 className="font-display font-extrabold text-3xl">Explore every local shop</h2>
          <p className="mt-1 text-base">Find more gifts, direct web stores, booking links, gift cards and in-person stops.</p>
          <label className="block mt-4 text-sm font-bold" htmlFor="local-search">Find a business</label>
          <input id="local-search" data-local-search type="search" placeholder="Shop name, interest or street" className="rounded-full border-2 border-[#c7b7eb] bg-white mt-1 py-3 px-4 w-full sm:max-w-lg outline-none focus:border-[#8b69c8]" />
          <label className="block mt-3 text-sm font-bold" htmlFor="local-mode">How do you want to shop?</label>
          <select id="local-mode" data-local-mode className="local-search-input max-w-lg"><option value="">All shopping options</option><option value="shop">Shop or order online</option><option value="gift">Gift cards</option><option value="book">Book an outing</option><option value="visit">Visit in person</option></select>
          <p data-local-search-status className="text-sm font-bold mt-2" role="status">{places.length} local places</p>
        </div>
        <nav aria-label="Browse by interest" className="flex flex-wrap gap-2 my-5">
          {shelves.map(shelf => <a key={shelf.id} href={'#' + shelf.id} style={{ backgroundColor: shelf.color }} className="local-action"><span aria-hidden="true">{shelf.symbol} </span>{shelf.title}</a>)}
        </nav>
        {shelves.map(shelf => <section key={shelf.id} id={shelf.id} data-merchant-group className="mt-6 scroll-mt-28">
          <div className="rounded-2xl px-4 py-3" style={{ backgroundColor: shelf.color }}>
            <h2 className="font-display font-extrabold text-[26px] leading-tight">{shelf.symbol} {shelf.title}</h2>
            <p className="mt-1 text-base">{shelf.note}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
            {shelf.places.map(place => <MerchantCard key={place.s} place={place} />)}
          </div>
        </section>)}
        {!places.length && <p className="p-5 bg-white rounded-2xl">The HOC directory is temporarily unavailable. Try the directory directly or check back soon.</p>}
      </section>

      <section className="mt-10 p-6 rounded-[24px] bg-white border-2 border-[#bfe3ea]">
        <h2 className="font-display font-extrabold text-2xl">Shop local, pay the shop directly</h2>
        <p className="mt-2 max-w-[75ch]">Kawaii Katz: Columbus uses Heart of Columbus's catalogs and shopping handoff. No new checkout or inventory system. Each shop sets its own prices, pickup options, availability and return policies. Some stores only offer a website or in-person shopping. Check age guidance and hours before visiting.</p>
        <a className="local-action local-primary mt-4" href={HOC_BROWSE}>Explore Heart of Columbus</a>
      </section>
    </main>
  </StorefrontChrome>
}
