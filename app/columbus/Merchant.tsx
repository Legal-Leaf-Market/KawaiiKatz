import { HOC_ORIGIN, hocListing } from '@/lib/columbus'
import { ACTION_LABELS, type LocalMerchant } from '@/lib/columbus-commerce'

export function MerchantActions({ place, compact = false }: { place: LocalMerchant; compact?: boolean }) {
  const actions = place.actions.filter(a => a.kind !== 'website' || !place.actions.some(x => x.kind === 'shop'))
  const hasCommerce = actions.some(a => a.kind !== 'website')
  const phone = typeof place.p === 'string' && place.p.replace(/\D/g, '').length >= 10 ? place.p.replace(/[^\d+]/g, '') : ''
  return <div className="flex flex-wrap items-center gap-2 mt-2">
    {place.catalog && !compact && <a href={'/columbus/shop/' + place.s} className="local-action local-primary">Shop curated products</a>}
    {actions.map((a, idx) => <a key={idx} href={a.href} data-columbus-action={place.s + '|' + a.kind}
      target="_blank" rel="noopener" className={'local-action ' + (a.kind === 'website' ? '' : 'local-primary')}>{ACTION_LABELS[a.kind]}</a>)}
    {!hasCommerce && !place.catalog && phone && <a href={'tel:' + phone} className="local-action">Call shop</a>}
    <a href={hocListing(place.s)} className="local-action" target="_blank" rel="noopener">HOC listing</a>
    <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place.a + ', Columbus, IN')} target="_blank" rel="noopener" className="local-action">Directions</a>
  </div>
}

export function CatalogGrid({ place, full = false, discover = false }: { place: LocalMerchant; full?: boolean; discover?: boolean }) {
  return <div className="local-grid" data-shop={place.s} data-name={place.n}
    data-address={place.a} data-hours={JSON.stringify(place.t || null)}
    data-live="" data-catalog-state="loading" data-limit="6" {...(discover ? { 'data-discover': '' } : {})} {...(full ? { 'data-full-catalog': '' } : {})}>
    <p className="muted py-5" role="status">Loading local products from Heart of Columbus…</p>
  </div>
}

export function MerchantCard({ place }: { place: LocalMerchant }) {
  return <article className="merchant-card bg-white border-2 border-[#f0dce7] rounded-[20px] p-5 flex flex-col gap-1.5 min-w-0"
    data-local-merchant data-modes={[place.catalog || place.actions.some(a => a.kind === 'shop' || a.kind === 'order') ? 'shop' : '', place.actions.some(a => a.kind === 'book') ? 'book' : '', place.actions.some(a => a.kind === 'gift') ? 'gift' : '', !place.catalog && !place.actions.some(a => a.kind !== 'website') ? 'visit' : ''].join(' ')} data-search={(place.n + ' ' + place.y + ' ' + place.a).toLowerCase()}>
    <p className="text-sm font-bold text-[#786a7c]">{place.y}</p>
    <h3 className="font-display font-extrabold text-[22px] leading-tight">{place.n}</h3>
    <p className="text-base mb-1">{place.a}, Columbus</p>
    {!place.catalog && !place.actions.some(a => a.kind !== 'website') && <p className="text-sm text-[#786a7c]">Visit or contact the shop for purchases.</p>}
    <MerchantActions place={place} />
  </article>
}

export function CatalogShelf({ place }: { place: LocalMerchant }) {
  return <section className="local-shelf bg-white rounded-[24px] border-2 border-[#e6dcff] p-4 sm:p-6 mt-4" id={'shop-' + place.s}>
    <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
      <div>
        <p className="text-sm font-bold text-[#786a7c]">{place.y}</p>
        <h3 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">{place.n}</h3>
        <p className="text-sm">{place.a}</p>
      </div>
      <a href={'/columbus/shop/' + place.s} className="local-action local-primary">Browse all local picks</a>
    </div>
    <CatalogGrid place={place} />
    <MerchantActions place={place} compact />
  </section>
}
