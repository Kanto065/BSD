import { EPC_RATINGS } from "@/lib/housing-tools";
import AreaFilters from "@/components/search/AreaFilters";
import DetectZone from "@/components/search/DetectZone";
import SuggestInput from "@/components/search/SuggestInput";
import { publicApiBase } from "@/lib/api";
import { SEARCH_PLACEHOLDER } from "@/lib/housing-api";
import { NEAR_MILES } from "@/lib/market-api";

// The search bar and filter row as a plain GET form, so it works without JavaScript and every filter is in the address.
// Voice, suggestions, Near Me and Detect My Zone are added by their own small client components.

const field = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const chk = "flex min-h-12 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800";

export default function SearchForm({ values, compact = false }: { values: Record<string, string | undefined>; compact?: boolean }) {
  const v = (k: string) => values[k] ?? "";
  return (
    <form action="/housing/search" method="get" role="search" aria-label="Search housing" className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SuggestInput source="housing" apiBase={publicApiBase()} id="hq" label="Search housing" placeholder={SEARCH_PLACEHOLDER} defaultValue={v("q")} />
        <div className="flex items-start gap-2">
        <input type="hidden" name="from" defaultValue={v("from")} />
        <DetectZone field="from" label="Near Me" />
        <button type="submit" className="press min-h-12 flex-1 rounded-lg bg-navy-shell px-6 text-base font-semibold text-white hover:bg-top-bar">Search</button>
        </div>
      </div>
      <details open={!compact} className="rounded-xl border border-slate-200 bg-white/70 px-3 py-1 open:pb-3">
        <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-navy-shell">Advanced Filters</summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AreaFilters id="h" zone={v("zone")} district={v("district")} area={v("area")} field={field} label="text-sm font-semibold text-slate-800" />
          <div className="self-end"><DetectZone /></div>
          <label className="text-sm font-semibold text-slate-800">Near Me radius
            <select name="miles" defaultValue={v("miles") || "5"} className={field}>{NEAR_MILES.map((m) => <option key={m} value={m}>{m} miles</option>)}</select>
          </label>
          <label className="text-sm font-semibold text-slate-800">Tenure
            <select name="tenure" defaultValue={v("tenure")} className={field}>
              <option value="">Any</option>
              <option value="SUBLET">Student Sublet (1-3 Mo)</option>
              <option value="LONG_TERM">Long Term (6-12 Mo)</option>
              <option value="ROOM_SHARE">Room Share</option>
              <option value="WHOLE_PROPERTY">Whole Property</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-800">EPC rating
            <select name="epc" defaultValue={v("epc")} className={field}>
              <option value="">Any</option>
              {EPC_RATINGS.slice(0, 6).map((r) => <option key={r} value={r}>{r === "A" ? "A only" : `A-${r}`}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-800">Budget min (£/month)
            <input name="minRent" inputMode="numeric" pattern="\d*" defaultValue={v("minRent")} placeholder="300" className={field} />
          </label>
          <label className="text-sm font-semibold text-slate-800">Budget max (£/month)
            <input name="maxRent" inputMode="numeric" pattern="\d*" defaultValue={v("maxRent")} placeholder="600" className={field} />
          </label>
          <label className="text-sm font-semibold text-slate-800">Sort
            <select name="sort" defaultValue={v("sort") || "newest"} className={field}>
              <option value="newest">Newest First</option>
              <option value="rent_asc">Rent: low to high</option>
              <option value="rent_desc">Rent: high to low</option>
            </select>
          </label>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-5">
          {([["bills", "Bills Included"], ["taxExempt", "Council Tax Exempt"], ["verified", "Verified Only"], ["femaleOnly", "Female Only"], ["accessible", "Accessible"]] as const).map(([k, l]) => (
            <label key={k} className={chk}><input type="checkbox" name={k} value="true" defaultChecked={v(k) === "true"} className="h-5 w-5" />{l}</label>
          ))}
        </div>
        {v("view") && <input type="hidden" name="view" value={v("view")} />}
        {v("video") && <input type="hidden" name="video" value="true" />}
        {v("kind") && <input type="hidden" name="kind" value={v("kind")} />}
      </details>
    </form>
  );
}
