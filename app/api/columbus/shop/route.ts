import { localCatalog } from '@/lib/columbus-commerce'
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams
  const result = await localCatalog(p.get('slug') || '', Number(p.get('top') || 0))
  return Response.json(result, { status: result.ok ? 200 : 404, headers: { 'Cache-Control': result.ok ? 'public, max-age=60, s-maxage=300' : 'no-store' } })
}
