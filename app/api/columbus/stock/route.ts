import { HOC_ORIGIN } from '@/lib/columbus'
import { curatedCatalog } from '@/lib/columbus-commerce'
export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!curatedCatalog(body?.slug) || !Array.isArray(body.lines)) return Response.json({ ok: false, sold: [] }, { status: 400 })
    const lines = body.lines.slice(0, 30).map((l: Record<string, unknown>) => ({
      productId: String(l.productId || '').slice(0, 100), variantId: String(l.variantId || '').slice(0, 100), url: String(l.url || '').slice(0, 1000),
    }))
    const r = await fetch(HOC_ORIGIN + '/api/stock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: body.slug, lines }), cache: 'no-store', signal: AbortSignal.timeout(6000) })
    const data = r.ok ? await r.json() : { ok: false, sold: [] }
    return Response.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch { return Response.json({ ok: false, sold: [] }, { status: 502 }) }
}
