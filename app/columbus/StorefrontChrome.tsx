import Script from 'next/script'
import { CatMark, PandaMark } from '@/components/BrandMark'
import FamilyLinks from '@/components/FamilyLinks'
import './columbus-commerce.css'

export default function StorefrontChrome({ children }: { children: React.ReactNode }) {
  // The local cart is HOC's own browser engine. Full-document links keep its
  // document-scoped lifecycle isolated from Kawaii Katz's affiliate cart.
  return <div className="min-h-screen bg-[#fffaf0] text-[#4f4550]" data-local-storefront>
    <header className="bg-white/95 border-b-[3px] border-[#ffb199] sticky top-0 z-40">
      <nav className="max-w-[1180px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2" aria-label="Columbus storefront">
        <a href="/columbus" className="inline-flex items-center gap-1.5 font-display font-extrabold text-lg"><CatMark size={26} /> Kawaii Katz: Columbus <PandaMark size={26} /></a>
        <div className="flex items-center flex-wrap gap-2 text-sm font-bold">
          <a href="/columbus/products" className="rounded-full px-3 py-2 hover:bg-[#ffe6d9]">Shop gifts</a>
          <a href="/columbus#shops" className="rounded-full px-3 py-2 hover:bg-[#ffe6d9]">Local shops</a>
          <a href="/" className="rounded-full px-3 py-2 hover:bg-[#ffe6d9]">Kawaii Katz</a>
          <button type="button" data-open-local-cart className="rounded-full px-4 py-2 bg-[#ffb199] border-2 border-[#ff8a65] font-display font-extrabold text-base">Local cart <span data-local-cart-count>0</span></button>
        </div>
      </nav>
    </header>
    {children}
    <footer className="bg-gradient-to-r from-[#bfe3ea] to-[#ffb199] mt-8 py-6">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6">
        <a href="/columbus" className="font-display font-extrabold text-xl inline-flex items-center gap-2"><CatMark size={26} /> Kawaii Katz: Columbus <PandaMark size={26} /></a>
        <FamilyLinks />
      </div>
    </footer>
    <Script src="/columbus-engine/cart.js" strategy="afterInteractive" />
    <Script src="/columbus-engine/browse.js" strategy="afterInteractive" />
    <Script src="/columbus-engine/discover.js" strategy="afterInteractive" />
  </div>
}
