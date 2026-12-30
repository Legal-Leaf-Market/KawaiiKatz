import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { localDirectory, merchantInfo, curatedCatalog } from '@/lib/columbus-commerce'
import StorefrontChrome from '../../StorefrontChrome'
import { CatalogGrid, MerchantActions } from '../../Merchant'

export const metadata: Metadata = {
  title: 'Local shop | Kawaii Katz: Columbus',
  robots: { index: false, follow: true },
}

export default async function LocalShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!curatedCatalog(slug)) notFound()
  const groups = await localDirectory()
  const place = groups.flatMap(g => g.places).find(p => p.s === slug)
  if (!place) notFound()
  const merchant = await merchantInfo(place)
  return <StorefrontChrome>
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 py-6">
      <a href="/columbus#shop" className="local-action mb-4">Back to local shopping</a>
      <section className="rounded-[24px] border-2 border-[#ffb199] bg-gradient-to-br from-[#ffe6d9] to-[#e6dcff] p-6">
        <p className="text-sm font-bold">Kawaii Katz: Columbus · Local shop</p>
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl leading-tight mt-1">{merchant.n}</h1>
        <p className="mt-2">{merchant.y} · {merchant.a}, Columbus</p>
        <MerchantActions place={merchant} compact />
      </section>
      <section className="mt-6 bg-white border-2 border-[#e6dcff] rounded-[24px] p-4 sm:p-6">
        <h2 className="font-display font-extrabold text-3xl">Shop the local collection</h2>
        <p className="mb-4 mt-1">Search and sort this family-oriented selection from the HOC product catalog, then add your favorites to your local cart.</p>
        {merchant.catalog ? <CatalogGrid place={merchant} full /> : <p>Product browsing is unavailable right now. Use the merchant’s website or HOC listing above.</p>}
      </section>
    </main>
  </StorefrontChrome>
}
