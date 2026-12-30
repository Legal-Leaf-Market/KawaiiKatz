import 'server-only'
import columbusFallback from './columbus-fallback.json'
import { HOC_ORIGIN, HOC_DIRECTORY, hocListing, localShelves, type LocalPlace, isColumbusSlug } from './columbus'
import { isAdultApparelByText } from './adult-apparel'
import { kidVerdict } from './kid-safe'

export type ActionKind = 'shop' | 'order' | 'book' | 'gift' | 'website'
export type MerchantAction = { kind: ActionKind; href: string }
export type LocalMerchant = LocalPlace & { actions: MerchantAction[]; catalog: boolean; snapshot: boolean }

const ACTIONS = new Set<ActionKind>(['shop', 'order', 'book', 'gift', 'website'])
const CATALOGS = new Set([
  'the-castle-games', 'cookie-paradise-llc', 'sugar-bayers-cookie-co',
  'sew-vivid-designs', 'the-bicycle-station', 'columbus-cycling-and-fitness',
  'tribal-blend-cat-cafe', 'black-jewell-popcorn',
])
export function curatedCatalog(slug: string) { return isColumbusSlug(slug) && CATALOGS.has(slug) }

// HOC renders its own public CTAs with this stable contract: data-hoc="slug|kind".
// Read these same checkout/booking URLs rather than creating a second action database.
function unescapeAttr(s: string) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
}
function href(value: unknown, https = false): string | null {
  if (typeof value !== 'string') return null
  try {
    const u = new URL(value)
    return (u.protocol === 'https:' || (!https && u.protocol === 'http:')) && !u.username && !u.password ? u.href : null
  } catch { return null }
}
export function merchantActions(html: string, slug: string): MerchantAction[] {
  const seen = new Set<string>()
  return Array.from(html.matchAll(/<a\b[^>]*>/gi)).flatMap(m => {
    const tag = m[0]
    const action = tag.match(/\bdata-hoc="([^"]+)"/)?.[1]?.split('|')
    const url = href(unescapeAttr(tag.match(/\bhref="([^"]+)"/)?.[1] || ''))
    const kind = action?.[1] as ActionKind
    if (action?.[0] !== slug || !ACTIONS.has(kind) || !url || seen.has(url)) return []
    seen.add(url)
    return [{ kind, href: url }]
  })
}
export async function localDirectory() {
  let data: unknown = null
  try {
    const res = await fetch(HOC_DIRECTORY, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) })
    if (res.ok) { const parsed = await res.json(); if (Array.isArray(parsed) && parsed.length) data = parsed }
  } catch {}
  return localShelves(data ?? columbusFallback.directory)
}

export async function merchantInfo(place: LocalPlace): Promise<LocalMerchant> {
  try {
    const res = await fetch(HOC_ORIGIN + '/b/' + encodeURIComponent(place.s) + '/', {
      next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000),
    })
    if (res.ok) {
      const html = await res.text()
      const grid = Array.from(html.matchAll(/<div\b[^>]*\bdata-shop="([^"]+)"[^>]*>/gi)).find(x => x[1] === place.s)?.[0] || ''
      return { ...place, actions: merchantActions(html, place.s),
        catalog: curatedCatalog(place.s) && !!grid, snapshot: /\bdata-snap="/.test(grid) }
    }
  } catch {}
  // A transient network failure must not turn a previously verified HOC merchant into an empty shop.
  const prior = columbusFallback.merchants.find(p => p.s === place.s)
  return prior ? { ...place, actions: prior.actions.filter(a => ACTIONS.has(a.kind as ActionKind)) as MerchantAction[], catalog: prior.catalog, snapshot: prior.snapshot } : { ...place, actions: [], catalog: false, snapshot: false }
}

type HVariant = { id: string; title: string; price: number; available: boolean; add?: string }
type HItem = { id: string; title: string; type?: string; url: string; image: string; price: number; available: boolean; variants: HVariant[]; buyOnSite?: boolean; pick?: boolean }
type HC = { ok: boolean; slug?: string; platform: string; origin: string; items: HItem[]; checked?: string; saved?: string; error?: string }
const PLATFORMS = new Set(['shopify', 'woocommerce', 'squarespace-commerce', 'snapshot', 'website'])
const blocked = /\b(?:nsfw|18\+|21\+|adult|erotic|sexy|lingerie|tobacco|cannabis|vape|cbd|thc|alcohol|beer|wine|whiskey|vodka|knife|dagger|gun|firearm|ammo|gore|bloody|tincture|supplement)\b/i

// Apply positive curation to HOC's already mapped inventory. Do not pull all
// hobbies or all clothing. The existing Kawaii Katz kid-text verdict remains
// the second gate; the store's actual age guidance is still the final word.
export function familyPick(slug: string, item: Pick<HItem, 'title' | 'type'>) {
  const hay = item.title + ' ' + (item.type || '')
  if (blocked.test(hay) || isAdultApparelByText(item.title, '')) return false
  if (slug === 'the-castle-games') {
    if (/dungeon crawler carl|cthulhu|stranger things|horror|warhammer|cards against humanity|exploding kittens nsfw/i.test(hay)) return false
    if (!/pokemon|pokémon|lorcana|one piece|board games?|card game|deck box|card sleeve|card binder|playmat|dice tray|dice set|jigsaw|puzzle|collector case|dragon shield/i.test(hay)) return false
    return kidVerdict(hay, 'collect', item.title).safe
  }
  if (slug === 'cookie-paradise-llc' || slug === 'sugar-bayers-cookie-co' || slug === 'black-jewell-popcorn') {
    return /cooki(e|es)|popcorn|pretzel|gift box|game piece|minis/i.test(hay)
  }
  if (slug === 'sew-vivid-designs') {
    return /\b(kids?|children|child|toddler|baby|youth|school|mascot|birthday|teacher|student|team)\b/i.test(hay) && kidVerdict(hay, 'apparel', item.title).safe
  }
  if (slug === 'the-bicycle-station' || slug === 'columbus-cycling-and-fitness') {
    return /\b(kids?|child|children|youth|junior|balance bike|training wheels|strider)\b/i.test(hay) && /bike|bicycle|helmet|bell|wheels?|gloves?|basket/i.test(hay)
  }
  if (slug === 'tribal-blend-cat-cafe') {
    return /cat|kitten|panda|plush|sticker|toy|tote|mug|gift card/i.test(hay) && !/coffee|espresso|tea leaves/i.test(hay)
  }
  return false
}

function validItem(raw: unknown, slug: string): raw is HItem {
  if (!raw || typeof raw !== 'object') return false
  const i = raw as HItem
  return typeof i.id === 'string' && i.id.length <= 180 && (i.buyOnSite || /^[a-zA-Z0-9_.-]+$/.test(i.id)) &&
    typeof i.title === 'string' && (i.type == null || typeof i.type === 'string') && i.available === true &&
    !!href(i.url) && !!href(i.image, true) && Number.isFinite(i.price) && i.price >= 0 &&
    Array.isArray(i.variants) && i.variants.length > 0 &&
    i.variants.every(v => typeof v.id === 'string' && typeof v.title === 'string' && Number.isFinite(v.price) && v.price >= 0 && typeof v.available === 'boolean') &&
    i.variants.some(v => v.available) && familyPick(slug, i)
}

async function readHoc(path: string): Promise<HC | null> {
  try {
    const r = await fetch(HOC_ORIGIN + path, { next: { revalidate: 900 }, signal: AbortSignal.timeout(15000) })
    if (r.ok) {
      const j = await r.json() as HC
      if (j.ok && Array.isArray(j.items) && href(j.origin)) return j
    }
  } catch {}
  return null
}

export async function localCatalog(slug: string, top = 0) {
  if (!curatedCatalog(slug)) return { ok: false as const, error: 'This merchant does not have a curated local shelf.' }
  // HOC uses the whole catalogue for stock filtering. Do the same so the
  // first 8 raw products cannot conceal safe picks farther down its feed.
  const shelves = await localDirectory()
  const place = shelves.flatMap(s => s.places).find(p => p.s === slug)
  if (!place) return { ok: false as const, error: 'This listing is not currently in the directory.' }
  const merchant = await merchantInfo(place)
  if (!merchant.catalog) return { ok: false as const, error: 'This merchant is not publishing a product catalogue.' }
  let data = await readHoc('/api/shop?slug=' + encodeURIComponent(slug))
  let saved: string | undefined
  if ((!data || !data.items.some(i => i.available && i.image)) && merchant.snapshot) {
    const snap = await readHoc('/catalogs/' + encodeURIComponent(slug) + '.json')
    if (snap?.checked) { data = snap; saved = snap.checked }
  }
  if (!data) return { ok: false as const, error: 'Their store is not answering right now. Visit the merchant directly.' }
  const items = data.items.filter(i => validItem(i, slug))
  // Saved-only catalogues are purchase links, never a guessed variant/cart.
  const mapped = items.map(i => ({ ...i, buyOnSite: !!i.buyOnSite || !PLATFORMS.has(data.platform) || !!saved }))
  const n = Math.max(0, Math.min(96, Math.floor(top || 0)))
  return { ok: true as const, slug, platform: data.platform, origin: data.origin,
    items: n ? mapped.slice(0, n) : mapped, stock: mapped.length, pictured: mapped.length, ...(saved ? { saved } : {}) }
}

export const ACTION_LABELS: Record<ActionKind, string> = { shop: 'Shop online', order: 'Order online', book: 'Book an outing', gift: 'Buy a gift card', website: 'Merchant website' }
