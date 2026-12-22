import type { Metadata } from "next";
import Link from "next/link";
import { MarketFrame, MarketMain } from "@/components/market/MarketFrame";
import { ListingGrid } from "@/components/market/ListingCard";
import MarketSearchForm from "@/components/market/MarketSearchForm";
import Pager from "@/components/market/Pager";
import { publicApiBase } from "@/lib/api";
import { cleanDistrict, districtLabel, districtOfArea } from "@/lib/areas";
import { MARKET_SORTS, NEAR_MILES, marketCategories, marketListings, searchHref, type MarketSearch } from "@/lib/market-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Browse | BayConnect Marketplace" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const chip = (on: boolean) => `press inline-flex min-h-12 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${on ? "border-bc-shell bg-bc-shell text-white" : "border-slate-300 bg-white text-bc-shell hover:border-bc-bar"}`;

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const on = (k: string) => one(sp[k]) === "true";
  const from = cleanDistrict(one(sp.from));
  const asked = one(sp.sort) ?? "";
  const f: MarketSearch = {
    q: one(sp.q), kind: one(sp.kind), category: one(sp.category), zone: one(sp.zone), district: cleanDistrict(one(sp.district)), area: one(sp.area),
    free: on("free"), b2b: on("b2b"), verified: on("verified"), recent: on("recent"), from,
    miles: from ? NEAR_MILES.find((m) => m === one(sp.miles)) ?? "5" : undefined,
    // Near Me puts the closest first unless another order was picked.
    sort: MARKET_SORTS.some((s) => s.value === asked) && !(asked === "recommended" && from) ? asked : from ? "nearest" : "recommended",
  };
  const page = Math.max(1, Math.min(1000, parseInt(one(sp.page) ?? "1", 10) || 1));
  const t = (v?: boolean) => (v ? "true" : undefined);
  const [cats, res] = await Promise.all([
    marketCategories(),
    marketListings({
      q: f.q, kind: f.kind, category: f.category, zone: f.zone, district: f.district || districtOfArea(f.area), free: t(f.free), b2b: t(f.b2b), verified: t(f.verified), recent: t(f.recent),
      from, miles: f.miles, sort: f.sort, page: String(page),
    }),
  ]);
  const advanced = Boolean(f.kind || f.category || f.zone || f.district || f.area);
  const clean = f.sort === "recommended" ? { ...f, sort: undefined } : f;

  return (
    <MarketFrame>
      <MarketMain title="Browse the Marketplace">
        <MarketSearchForm id="s" apiBase={publicApiBase()} categories={cats.ok ? cats.data.categories : []} f={f} open={advanced} />
        <nav aria-label="Quick filters" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {/* Sold, reserved and expired items are never in this list, so Available Now is always on. */}
          <span className={chip(true)}>Available Now</span>
          <Link href={searchHref({ ...clean, verified: !f.verified })} aria-current={f.verified || undefined} className={chip(!!f.verified)}>Trust Badge</Link>
          <Link href={searchHref({ ...clean, recent: !f.recent })} aria-current={f.recent || undefined} className={chip(!!f.recent)}>Newly Listed This Week</Link>
          <Link href={searchHref({ ...clean, free: !f.free })} aria-current={f.free || undefined} className={chip(!!f.free)}>Give Away (Free)</Link>
          <Link href={searchHref({ ...clean, b2b: !f.b2b })} aria-current={f.b2b || undefined} className={chip(!!f.b2b)}>B2B & Commercial</Link>
        </nav>

        <div className="mt-6" aria-live="polite">
          {!res.ok ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">Listings could not be loaded. Please try again shortly.</p>
          ) : res.data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">
              <p>No listings match your search.</p>
              <p className="mt-3 flex flex-wrap gap-x-5">
                <Link href="/search" className="inline-flex min-h-12 items-center font-semibold text-bc-bar underline">Clear the filters</Link>
                <Link href="/post-listing" className="inline-flex min-h-12 items-center font-semibold text-bc-bar underline">Post a buyer request</Link>
              </p>
              {page > 1 && <Pager page={page} pageSize={res.data.pageSize} total={Math.max(res.data.total, page * res.data.pageSize)} href={(p) => searchHref({ ...clean, page: p })} />}
            </div>
          ) : (
            <>
              <p className="mb-3 text-sm text-slate-600">
                {res.data.total} {res.data.total === 1 ? "listing" : "listings"}{from ? ` within ${f.miles} miles of ${districtLabel(from)}` : ""}
              </p>
              <ListingGrid items={res.data.items} apiBase={publicApiBase()} />
              <Pager page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} href={(p) => searchHref({ ...clean, page: p })} />
            </>
          )}
        </div>
      </MarketMain>
    </MarketFrame>
  );
}
