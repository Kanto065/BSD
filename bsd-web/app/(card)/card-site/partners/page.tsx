import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, LocateFixed } from "lucide-react";
import { CardFrame, CardMain } from "@/components/card/CardFrame";
import DealCard, { type Deal } from "@/components/card/DealCard";
import Pager from "@/components/market/Pager";
import DetectZone from "@/components/search/DetectZone";
import SuggestInput from "@/components/search/SuggestInput";
import ZoneSelect from "@/components/ZoneSelect";
import { apiGet, publicApiBase } from "@/lib/api";
import { ZONES } from "@/lib/content";
import { DEALS, DEAL_PILLS, PASS_SEARCH } from "@/lib/pass-doc";
import { PUBLIC_LABELS as T, SITE_NAV } from "@/lib/pass-site-labels";
import { ALL_DISTRICTS, SORT_OPTIONS, filterQuery, readFilters, type SearchFilters } from "@/lib/search-filters";
import { SITES } from "@/lib/site";
import { localitySlug } from "@/lib/slug";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${SITE_NAV.partners} | BSD Privilege Pass` };

type SP = Record<string, string | string[] | undefined>;
const field = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900";
const label = "block text-sm font-semibold text-slate-800";
const pill = (on: boolean) => `press inline-flex min-h-12 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${on ? "bg-teal-700 text-white" : "border border-slate-300 bg-white text-bc-shell hover:border-teal-700"}`;

const href = (f: Partial<SearchFilters>, page = 1) => {
  const s = filterQuery(f, page > 1 ? { page: String(page) } : {});
  return s ? `/partners?${s}` : "/partners";
};

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = readFilters(sp);
  const page = Math.max(1, Math.min(1000, parseInt(String(sp.page ?? "1"), 10) || 1));
  const apiBase = publicApiBase();
  // The API answers with a 60 second public cache, so the page reuses it for the same time.
  const res = await apiGet<{ items: Deal[]; page: number; pageSize: number; total: number }>(`/pass/partners?${filterQuery(f, { page: String(page), pageSize: "12" })}`, { revalidate: 60 });
  const toggle = (patch: Partial<SearchFilters>) => href({ ...f, ...patch });
  const advanced = Boolean(sp.filters || f.zone || f.district || f.locality || f.sort);

  return (
    <CardFrame>
      <CardMain title={DEALS.title} intro={DEALS.tagline}>
        <form action="/partners" method="get" role="search" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          {(["category", "offer", "open", "verified"] as const).map((k) => f[k] && <input key={k} type="hidden" name={k} value={f[k]} />)}
          <SuggestInput apiBase={apiBase} id="q" label={T.searchLabel} placeholder={PASS_SEARCH} defaultValue={f.q} origin={SITES.bsd.origin} />
          <details open={advanced} className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-teal-800">
              Advanced Filters
              <ChevronDown className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" />
            </summary>
            <div className="grid gap-3 pb-2 sm:grid-cols-2">
              <div>
                <label htmlFor="zone" className={label}>{T.zoneLabel}</label>
                <ZoneSelect id="zone" name="zone" defaultValue={f.zone} className={field} />
              </div>
              <div>
                <label htmlFor="district" className={label}>Postcode sector</label>
                <select id="district" name="district" defaultValue={f.district} className={field}>
                  <option value="">Any postcode</option>
                  {ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="locality" className={label}>Area</label>
                <select id="locality" name="locality" defaultValue={f.locality} className={field}>
                  <option value="">Any area</option>
                  {ZONES.flatMap((z) => z.localities).map((l) => <option key={l} value={localitySlug(l)}>{l}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sort" className={label}>Sort</label>
                <select id="sort" name="sort" defaultValue={f.sort} className={field}>
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <DetectZone />
            </div>
          </details>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="press min-h-12 rounded-full bg-teal-700 px-6 text-sm font-semibold text-white hover:bg-teal-800">{T.searchButton}</button>
            <a href={`${SITES.bsd.origin}/search?near=1&offer=1`} className="inline-flex min-h-12 items-center gap-2 px-2 text-sm font-semibold text-teal-800 hover:underline"><LocateFixed className="h-4 w-4" aria-hidden="true" />Near Me</a>
          </div>
        </form>
        <nav aria-label="Deal types" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {DEAL_PILLS.map((p) => {
            const on = f.category === p.category && f.offer === p.offer;
            return <Link key={p.label} href={toggle({ category: p.category, offer: p.offer })} aria-current={on ? "true" : undefined} className={pill(on)}>{p.label}</Link>;
          })}
        </nav>
        <nav aria-label="Quick filters" className="mt-2 flex flex-wrap gap-2">
          <Link href={toggle({ open: f.open ? "" : "1" })} aria-current={f.open ? "true" : undefined} className={pill(!!f.open)}>Open Now</Link>
          <Link href={toggle({ verified: f.verified ? "" : "1" })} aria-current={f.verified ? "true" : undefined} className={pill(!!f.verified)}>Verified Partner</Link>
        </nav>
        {!res.ok ? (
          <p className="mt-6 text-slate-700">{T.partnersDown}</p>
        ) : res.data.items.length === 0 ? (
          <p className="mt-6 text-slate-700">{T.noPartners} <Link href="/partners" className="font-semibold text-teal-800 underline">See all deals</Link></p>
        ) : (
          <>
            <ul role="list" className="mt-6 grid gap-4 sm:grid-cols-2">
              {res.data.items.map((p) => <li key={p.slug}><DealCard deal={p} apiBase={apiBase} /></li>)}
            </ul>
            <Pager page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} href={(n) => href(f, n)} />
          </>
        )}
      </CardMain>
    </CardFrame>
  );
}
