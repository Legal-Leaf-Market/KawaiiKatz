import type { Metadata } from 'next'
import Link from 'next/link'
import { CatMark, PandaMark } from '@/components/BrandMark'
import FamilyLinks from '@/components/FamilyLinks'
import JsonLd from '@/components/JsonLd'
import { pageNode } from '@/lib/schema'
import { SITE_URL } from '@/lib/site'
import { HOC_DIRECTORY, HOC_BROWSE, hocListing, localShelves } from '@/lib/columbus'

const TITLE = 'Kawaii Katz: Columbus'
const DESC = 'Discover games, trading cards, books, creative gifts and sweet family outings right here in Columbus, Indiana, from the Heart of Columbus directory.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: '/columbus' },
  openGraph: { title: TITLE, description: DESC, url: SITE_URL + '/columbus', type: 'website' },
}

export const revalidate = 3600

export default async function ColumbusPage() {
  let data: unknown = []
  try {
    // The existing public HOC search index is our one source of merchant facts.
    const response = await fetch(HOC_DIRECTORY, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) })
    if (response.ok) data = await response.json()
  } catch {
    // Don't manufacture listings during an upstream outage.
  }
  const shelves = localShelves(data)
  const count = shelves.reduce((sum, shelf) => sum + shelf.places.length, 0)

  return (
    <div className="min-h-screen bg-[#fffaf0] text-[#4f4550]">
      <JsonLd nodes={[pageNode({ path: '/columbus', name: TITLE, description: DESC })]} />
      <header className="bg-white/90 border-b-[3px] border-[#ffb199]">
        <nav aria-label="Local guide navigation" className="max-w-[1180px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex gap-2 items-center font-display font-extrabold text-xl">
            <CatMark size={30} /> Kawaii Katz <PandaMark size={30} />
          </Link>
          <div className="flex gap-1 flex-wrap font-bold text-sm">
            <Link className="rounded-full px-3 py-2 hover:bg-[#ffe6d9]" href="/">Online shop</Link>
            <Link className="rounded-full px-3 py-2 hover:bg-[#ffe6d9]" href="/gifts">Gift guides</Link>
            <span className="rounded-full bg-[#bfe3ea] px-3 py-2" aria-current="page">Columbus</span>
          </div>
        </nav>
      </header>

      <main className="max-w-[1180px] mx-auto px-4 sm:px-6 py-6 sm:py-9">
        <section className="relative rounded-[30px] border-[3px] border-[#ffb199] bg-gradient-to-br from-[#ffe6d9] via-[#fff0f5] to-[#bfe3ea] overflow-hidden p-6 sm:p-10 shadow-[0_8px_24px_rgba(255,138,101,.16)]">
          <div className="flex items-center gap-4 sm:gap-10">
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold text-[#6d596d] text-base">Columbus, Indiana</p>
              <h1 className="font-display font-extrabold leading-[1.05] text-[38px] sm:text-[62px] mt-1">Kawaii Katz: Columbus</h1>
              <p className="font-display text-[23px] sm:text-[29px] font-bold mt-3">Little finds. Big hometown love.</p>
              <p className="text-base sm:text-lg leading-relaxed max-w-[61ch] mt-3">
                A local gift hunt for kids, collectors, creative minds and the whole family. Discover shops and special outings around our town, all through Heart of Columbus.
              </p>
              <p className="mt-5 font-bold text-sm text-[#665566]">
                {count > 0 ? count + ' local places to discover' : 'Explore our hometown'}
              </p>
            </div>
            <div className="hidden sm:flex shrink-0 items-end -space-x-2" aria-hidden="true">
              <CatMark size={140} className="drop-shadow-lg -rotate-6" />
              <PandaMark size={130} className="drop-shadow-lg rotate-6" />
            </div>
          </div>
        </section>

        {shelves.length ? (
          <>
            <nav aria-label="Browse by interest" className="flex flex-wrap gap-2 my-6">
              {shelves.map(shelf => (
                <a key={shelf.id} href={'#' + shelf.id} style={{ backgroundColor: shelf.color }}
                  className="px-4 py-2.5 border-2 border-white rounded-full font-display font-extrabold text-[16px] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2">
                  <span aria-hidden="true">{shelf.symbol} </span>{shelf.title}
                </a>
              ))}
            </nav>

            {shelves.map(shelf => (
              <section key={shelf.id} id={shelf.id} className="mt-8 scroll-mt-6">
                <div className="rounded-2xl px-4 py-4 sm:px-5" style={{ backgroundColor: shelf.color }}>
                  <h2 className="font-display font-extrabold text-[26px] sm:text-[30px] leading-tight">
                    <span aria-hidden="true">{shelf.symbol} </span>{shelf.title}
                  </h2>
                  <p className="mt-1 text-base max-w-[70ch]">{shelf.note}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                  {shelf.places.map(place => (
                    <article key={place.s} className="flex flex-col gap-2 bg-white border-2 border-[#f0dce7] rounded-[20px] p-5 hover:border-[#d7a7d1] transition-colors">
                      <p className="text-sm font-bold text-[#786a7c]">{place.y}</p>
                      <h3 className="font-display font-extrabold text-[22px] leading-tight">{place.n}</h3>
                      <p className="text-base">{place.a}, Columbus</p>
                      <a className="mt-auto pt-3 font-display font-extrabold text-[16px] text-[#6b3d68] underline underline-offset-4 hover:text-[#4f4550] focus-visible:outline-2 focus-visible:outline-offset-2"
                        href={hocListing(place.s)} aria-label={'Explore ' + place.n + ' on Heart of Columbus'}>
                        {place.f ? 'Shop & details on HOC' : 'Visit listing on HOC'}
                      </a>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </>
        ) : (
          <section className="mt-6 border-2 border-[#ffb199] rounded-2xl bg-white p-6">
            <h2 className="font-display font-extrabold text-2xl">Our local list is refreshing</h2>
            <p className="mt-2 text-base">Heart of Columbus listings are temporarily unavailable here. Browse the directory directly or check back soon.</p>
          </section>
        )}

        <section className="mt-10 p-6 rounded-[24px] bg-white border-2 border-[#bfe3ea]">
          <h2 className="font-display font-extrabold text-2xl">Keep exploring Columbus</h2>
          <p className="mt-2 text-base max-w-[74ch]">Listings and shop links come directly from Heart of Columbus. Check the shop's current hours, age guidance, availability and gift options before visiting. Being included here does not mean a business is affiliated with Kawaii Katz.</p>
          <a href={HOC_BROWSE} className="inline-block mt-4 rounded-full px-5 py-3 bg-[#bfe3ea] font-display font-extrabold hover:bg-[#a5d8e3]">Browse Heart of Columbus</a>
        </section>
      </main>
      <footer className="bg-gradient-to-r from-[#bfe3ea] to-[#ffb199] mt-5 py-6">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6">
          <Link href="/" className="font-display font-extrabold text-xl inline-flex items-center gap-2"><CatMark size={26} /> Kawaii Katz <PandaMark size={26} /></Link>
          <FamilyLinks />
        </div>
      </footer>
    </div>
  )
}
