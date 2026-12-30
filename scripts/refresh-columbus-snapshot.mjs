// Capture only the existing HOC listings used by this editorial storefront.
// This is an outage fallback, never a new merchant or inventory database.
import { readFile, writeFile } from 'node:fs/promises'
const origin = 'https://heartofcolumbus.shop'
const shelves = await readFile('lib/columbus.ts', 'utf8')
const slugs = [...shelves.matchAll(/slugs: \[([^\]]+)\]/g)].flatMap(m => [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1]))
const commerce = await readFile('lib/columbus-commerce.ts', 'utf8')
const catalogSlugs = [...commerce.match(/const CATALOGS = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1])
const directoryRes = await fetch(origin + '/data/directory.json', {signal:AbortSignal.timeout(20000)})
if(!directoryRes.ok) throw Error('HOC directory failed')
const directory = (await directoryRes.json()).filter(p => slugs.includes(p.s) && !p.closed && p.a?.trim())
if(!directory.length) throw Error('No HOC listings returned')
const allowed = new Set(['shop','order','book','gift','website'])
const merchants = await Promise.all(directory.map(async p => {
  const res = await fetch(origin + '/b/' + encodeURIComponent(p.s) + '/', {signal:AbortSignal.timeout(20000)})
  if (!res.ok) throw Error('HOC listing failed: '+p.s)
  const html = await res.text()
  const grid = [...html.matchAll(/<div\b[^>]*\bdata-shop="([^"]+)"[^>]*>/gi)].find(x=>x[1]===p.s)?.[0] || ''
  const seen=new Set()
  const actions=[...html.matchAll(/<a\b[^>]*>/gi)].flatMap(m => {
    const parts=m[0].match(/\bdata-hoc="([^"]+)"/)?.[1]?.split('|')
    const raw=m[0].match(/\bhref="([^"]+)"/)?.[1]?.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
    try {
      const url=new URL(raw)
      if(parts?.[0]!==p.s || !allowed.has(parts[1]) || !['https:','http:'].includes(url.protocol) || url.username || url.password || seen.has(url.href))return []
      seen.add(url.href)
      return [{kind:parts[1],href:url.href}]
    } catch {return []}
  })
  return {s:p.s,actions,catalog:catalogSlugs.includes(p.s)&&!!grid,snapshot:/\bdata-snap="/.test(grid)}
}))
await writeFile('lib/columbus-fallback.json', JSON.stringify({captured:new Date().toISOString().slice(0,10),directory,merchants},null,2)+'\n')
console.log('HOC outage fallback:',directory.length,'listings;',merchants.filter(m=>m.catalog).length,'catalogs')
