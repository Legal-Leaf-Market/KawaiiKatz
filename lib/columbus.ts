/**
 * Columbus is an editorial view over the Heart of Columbus directory, not a
 * second directory. Keep only the HOC slugs and our shelf headings here.
 * Names, addresses, types and availability come from HOC on every refresh.
 * Explicit curation is intentional: the general hobbies category contains
 * adult-oriented businesses, and is not safe to import wholesale.
 */
export const HOC_ORIGIN = 'https://heartofcolumbus.shop'
export const HOC_DIRECTORY = HOC_ORIGIN + '/data/directory.json'
const REF = 'utm_source=kawaiikatz&utm_medium=referral&utm_campaign=columbus'

export const LOCAL_SHELVES = [
  { id: 'games', title: 'Game night & collectibles', note: 'For the board game fan, card collector, video gamer or miniature enthusiast.', symbol: '🎲', color: '#e6dcff', slugs: ['bored-games-llc', 'the-castle-games', 'granny-beas', 'copper-creek-coatings-and-farm-toys', 'the-bicycle-station', 'columbus-cycling-and-fitness'] },
  { id: 'books', title: 'Books & little treasures', note: 'For readers, curious minds and that person who is impossible to buy for.', symbol: '📚', color: '#ffd9e8', slugs: ['viewpoint-books', 'viewpoint-books-chapter-two', 'bakers-fine-gifts-and-accessories', 'columbus-visitors-center-gift-shop', 'hidden-treasures-finders-keepers', 'wild-wisdom'] },
  { id: 'make', title: 'For the creative kid', note: 'Explore interests in sewing, fiber crafts, music and making things together.', symbol: '🧶', color: '#bfe3ea', slugs: ['sew-crazy', 'shabby-sheep-and-ewe', 'tom-picketts-music-center', 'sew-vivid-designs'] },
  { id: 'treats', title: 'Sweet little adventures', note: 'A treat stop can turn a gift hunt into a family afternoon.', symbol: '🍦', color: '#ffe6b5', slugs: ['zaharakos-ice-cream-parlor', 'winnie-mochi-donut', 'yoyo-boba-teahouse', 'smallz-ice-cream', 'miss-rachels-neat-treats', 'koveners-korner-ice-cream', 'tribal-blend-cat-cafe', 'cookie-paradise-llc', 'sugar-bayers-cookie-co', 'black-jewell-popcorn'] },
  { id: 'experiences', title: 'Make a memory', note: 'An experience can be a gift, too. Ask each place about ages and booking.', symbol: '🎨', color: '#d6edd6', slugs: ['craft-and-bounce-with-us', '411-gallery', 'miss-pollys-music-class', 'dorothys-playhouse'] },
] as const

export type LocalPlace = { s: string; n: string; y: string; a: string; r: string; f?: number; o?: number; k?: number; p?: string; t?: number[][]; i?: string; closed?: number }

function isPlace(value: unknown): value is LocalPlace {
  if (!value || typeof value !== 'object') return false
  const p = value as Record<string, unknown>
  return typeof p.s === 'string' && /^[a-z0-9-]+$/.test(p.s) &&
    typeof p.n === 'string' && typeof p.y === 'string' &&
    typeof p.a === 'string' && typeof p.r === 'string'
}

export function localShelves(data: unknown) {
  const bySlug = new Map<string, LocalPlace>()
  if (Array.isArray(data)) {
    for (const p of data) if (isPlace(p) && !p.closed && p.a.trim()) bySlug.set(p.s, p)
  }
  return LOCAL_SHELVES.map(shelf => ({
    ...shelf,
    places: shelf.slugs.flatMap(slug => {
      const place = bySlug.get(slug)
      return place ? [place] : []
    }),
  })).filter(shelf => shelf.places.length)
}

export function hocListing(slug: string) {
  return HOC_ORIGIN + '/b/' + encodeURIComponent(slug) + '/?' + REF
}

export const HOC_BROWSE = HOC_ORIGIN + '/explore/?' + REF

export function isColumbusSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && LOCAL_SHELVES.some(shelf => shelf.slugs.some(s => s === slug))
}