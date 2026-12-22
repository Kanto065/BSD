import { ChevronDown, Search } from "lucide-react";
import AreaFilters from "@/components/search/AreaFilters";
import DetectZone from "@/components/search/DetectZone";
import SuggestInput from "@/components/search/SuggestInput";
import { KIND_OPTIONS, MARKET_SORTS, NEAR_MILES, type MarketCategory, type MarketSearch } from "@/lib/market-api";

// The Marketplace search (document section 2): words or voice, Near Me, Search, then the Advanced Filters. A plain GET
// form, so it works before any script loads.

const field = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900";
const label = "block text-left text-sm font-medium text-slate-800";

export default function MarketSearchForm({ id, apiBase, categories, f = {}, open = false }: { id: string; apiBase: string; categories: MarketCategory[]; f?: MarketSearch; open?: boolean }) {
  return (
    <form id={id} action="/search" method="get" role="search" className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SuggestInput source="market" apiBase={apiBase} id={`${id}-q`} label="What are you looking for?" placeholder="What are you looking for?" defaultValue={f.q ?? ""} />
        <div className="flex items-start gap-2">
          <input type="hidden" name="from" defaultValue={f.from ?? ""} />
          <DetectZone field="from" label="Near Me" />
          <button type="submit" className="press inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-bc-bar px-6 text-base font-semibold text-white hover:bg-bc-shell"><Search className="h-5 w-5" aria-hidden="true" />Search</button>
        </div>
      </div>
      <details open={open} className="group">
        <summary className="mt-1 inline-flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-bc-bar">Advanced Filters<ChevronDown className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" /></summary>
        <div className="grid gap-3 pb-1 sm:grid-cols-2 lg:grid-cols-4">
          <AreaFilters id={id} zone={f.zone} district={f.district} area={f.area} field={field} label={label} />
          <div className="self-end"><DetectZone /></div>
          <div>
            <label htmlFor={`${id}-kind`} className={label}>Type</label>
            <select id={`${id}-kind`} name="kind" defaultValue={f.kind ?? ""} className={field}><option value="">All types</option>{KIND_OPTIONS.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}</select>
          </div>
          <div>
            <label htmlFor={`${id}-cat`} className={label}>Category</label>
            <select id={`${id}-cat`} name="category" defaultValue={f.category ?? ""} className={field}><option value="">All categories</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
          </div>
          <div>
            <label htmlFor={`${id}-miles`} className={label}>Near Me radius</label>
            <select id={`${id}-miles`} name="miles" defaultValue={f.miles || "5"} className={field}>{NEAR_MILES.map((m) => <option key={m} value={m}>{m} miles</option>)}</select>
          </div>
          <div>
            <label htmlFor={`${id}-sort`} className={label}>Sort by</label>
            <select id={`${id}-sort`} name="sort" defaultValue={f.sort || "recommended"} className={field}>{MARKET_SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </div>
        </div>
      </details>
      {(["free", "b2b", "verified", "recent"] as const).map((k) => f[k] && <input key={k} type="hidden" name={k} value="true" />)}
    </form>
  );
}
