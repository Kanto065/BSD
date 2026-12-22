import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, MessageCircle, Send } from "lucide-react";
import { MarketFrame, MarketMain } from "@/components/market/MarketFrame";
import Pager from "@/components/market/Pager";
import { cleanDistrict, districtLabel } from "@/lib/areas";
import { ALL_DISTRICTS } from "@/lib/search-filters";
import { WANTED_BOARD, marketCategories, marketListings, priceLabel, whatsappLink, type MarketListItem } from "@/lib/market-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buyer Requests | BayConnect Marketplace" };

const field = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const label = "block text-sm font-medium text-slate-800";
const btn = "press mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white";

// A private person's number is never on the board, so their button opens the secure message instead of WhatsApp.
function RequestCard({ r }: { r: MarketListItem }) {
  const chat = whatsappLink(r);
  const done = r.status === "SOLD";
  return (
    <li className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600"><span className="font-semibold text-slate-900">{r.sellerName ?? "Community member"}</span><span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden="true" />{districtLabel(r.postcodeDistrict)}</span></p>
      <h2 className="mt-2 font-heading text-lg font-bold leading-snug text-bc-shell"><Link href={`/listing/${r.slug}`} className="hover:text-bc-bar">{r.title}</Link></h2>
      <p className="mt-1 flex-1 text-sm text-slate-700">{r.pricePence === null ? priceLabel(r) : `Budget ${priceLabel(r)}`}{r.negotiable ? ", negotiable" : ""}</p>
      {done ? (
        <p className="mt-4 font-semibold text-green-800">Fulfilled</p>
      ) : chat ? (
        <a href={chat} target="_blank" rel="noopener noreferrer" className={`${btn} bg-green-700 hover:bg-green-800`}><MessageCircle className="h-5 w-5" aria-hidden="true" />Offer Item / Service on WhatsApp</a>
      ) : (
        <Link href={`/listing/${r.slug}#contact`} className={`${btn} bg-bc-bar hover:bg-bc-shell`}><Send className="h-5 w-5" aria-hidden="true" />Offer Item / Service</Link>
      )}
    </li>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Math.min(1000, parseInt(sp.page ?? "1", 10) || 1));
  const status = sp.status === "fulfilled" ? "fulfilled" : "open";
  const district = cleanDistrict(sp.district);
  const [cats, res] = await Promise.all([marketCategories(), marketListings({ kind: "BUY", category: sp.category, district, status, page: String(page) })]);
  const href = (p: number) => {
    const qs = new URLSearchParams(Object.entries({ category: sp.category ?? "", district, status: status === "open" ? "" : status, page: p > 1 ? String(p) : "" }).filter(([, v]) => v));
    return `/buyer-requests${qs.size ? `?${qs}` : ""}`;
  };
  return (
    <MarketFrame>
      <MarketMain title={WANTED_BOARD.title} intro={WANTED_BOARD.text}>
        <Link href="/post-listing" className="press inline-flex min-h-12 items-center rounded-full bg-bc-bar px-6 text-base font-semibold text-white hover:bg-bc-shell">Post a Buy Request</Link>
        <form method="get" action="/buyer-requests" className="mt-6 grid items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
          <div><label htmlFor="bc" className={label}>Category</label><select id="bc" name="category" defaultValue={sp.category ?? ""} className={field}><option value="">All categories</option>{cats.ok && cats.data.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
          <div><label htmlFor="bd" className={label}>Postcode Sector</label><select id="bd" name="district" defaultValue={district} className={field}><option value="">All SA1-SA34</option>{ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
          <div><label htmlFor="bs" className={label}>Status</label><select id="bs" name="status" defaultValue={status} className={field}><option value="open">Open</option><option value="fulfilled">Fulfilled</option></select></div>
          <button type="submit" className="press min-h-12 rounded-full border border-slate-300 px-6 text-base font-semibold text-bc-shell hover:border-bc-bar">Filter</button>
        </form>
        <div className="mt-6" aria-live="polite">
          {!res.ok ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">Requests could not be loaded. Please try again shortly.</p>
          ) : res.data.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">{status === "open" ? "No open requests here yet." : "No fulfilled requests here yet."}</p>
          ) : (
            <>
              <ul role="list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{res.data.items.map((r) => <RequestCard key={r.slug} r={r} />)}</ul>
              <Pager page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} href={href} />
            </>
          )}
        </div>
      </MarketMain>
    </MarketFrame>
  );
}
