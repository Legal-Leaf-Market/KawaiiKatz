import { HOC_ORIGIN, isColumbusSlug } from '@/lib/columbus'
export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!isColumbusSlug(body?.slug) || !['cart', 'product', 'order', 'book', 'shop', 'website', 'gift'].includes(body.kind)) return Response.json({ ok: false }, { status: 400 })
    // Only the existing HOC anonymous conversion fields, never cookies or personal data.
    const payload = { slug: body.slug, kind: body.kind, click: String(body.click || '').slice(0, 24), ids: Array.isArray(body.ids) ? body.ids.slice(0, 30).map((s: unknown) => String(s).slice(0, 100)) : [], items: Math.max(0, Math.min(200, Number(body.items) || 0)), total: Math.max(0, Math.min(20000, Number(body.total) || 0)) }
    const r = await fetch(HOC_ORIGIN + '/api/handoff', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store', signal: AbortSignal.timeout(5000) })
    return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 })
  } catch { return Response.json({ ok: false }, { status: 502 }) }
}
