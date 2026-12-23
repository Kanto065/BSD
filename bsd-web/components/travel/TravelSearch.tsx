"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import SosModal from "@/components/hub/SosModal";
import { A, btnPrimary, field, label } from "@/components/hub/ui";
import AreaFilters from "@/components/search/AreaFilters";
import DetectZone from "@/components/search/DetectZone";
import SpeechButton from "@/components/voice/SpeechButton";
import { SCOPES, SEARCH_INDEX, searchTravel, type Scope } from "@/lib/travel";

// Search with suggestions while typing, the pills that narrow it, the action chips and the filter drawer. A plain keyword
// match over a small list, no AI and no outside service. The drawer opens the ride list with the same filters.

const chip = "press inline-flex min-h-12 items-center rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/30";
const row = "-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0";

export default function TravelSearch({ rides }: { rides?: Record<string, number> }) {
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<"" | Scope>("");
  const hits = searchTravel(q, scope, rides);
  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="sr-only" htmlFor="travel-q">Search travel guides</label>
        <input id="travel-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Heathrow Bus, BRP Setup, NVR Form, Ride Share..." className={`${field} mt-0`} autoComplete="off" />
        <div className="mt-2 text-navy-shell empty:hidden"><SpeechButton onText={setQ} label="Voice Search" /></div>
      </form>
      {q.trim().length > 1 && (
        <div role="status" className="mt-2 rounded-xl bg-white p-2 text-slate-900">
          {hits.length === 0 ? <p className="p-2">Nothing matched. Try a word like Heathrow, BRP, NVR or ride.</p> : (
            <ul role="list">
              {hits.map((h) => (
                <li key={h.label}>
                  <A href={h.href} className="flex min-h-12 flex-wrap items-center gap-x-2 rounded-lg px-2 hover:bg-slate-100">
                    <span className="font-semibold text-top-bar">{h.label}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">{h.place}</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">{h.status}</span>
                  </A>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <ul role="list" aria-label="Search in" className={row}>
        {SCOPES.map((s) => (
          <li key={s.value} className="shrink-0"><button type="button" aria-pressed={scope === s.value} onClick={() => setScope(s.value)} className={scope === s.value ? "press inline-flex min-h-12 items-center rounded-full bg-white px-4 text-sm font-semibold text-navy-shell" : chip}>{s.label}</button></li>
        ))}
      </ul>
      <ul role="list" aria-label="Quick links" className={row}>
        {SEARCH_INDEX.filter((c) => c.chip && (!scope || c.scope === scope)).map((c) => (
          <li key={c.label} className="shrink-0"><A href={c.href} className={chip}>{c.label}</A></li>
        ))}
        <li className="shrink-0"><A href="https://www.heathrow.com/arrivals" className={chip}>Heathrow Arrivals (Official)</A></li>
        <li className="shrink-0"><SosModal triggerClass="press inline-flex min-h-12 items-center rounded-full bg-red-700 px-4 text-sm font-semibold text-white" label="Emergency SOS" /></li>
      </ul>
      <details className="mt-3">
        <summary className={`${chip} w-fit cursor-pointer list-none gap-2 [&::-webkit-details-marker]:hidden`}><SlidersHorizontal className="size-4" aria-hidden="true" />Advanced Filters</summary>
        <form action="/travel/rides" className="mt-3 grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 text-slate-900 sm:grid-cols-3">
          <AreaFilters id="tr" field={field} label={label} />
          <label className="flex min-h-12 items-center gap-3 font-semibold"><input type="checkbox" name="verified" value="true" className="h-6 w-6 accent-top-bar" /> Community Verified Driver</label>
          <DetectZone />
          <button type="submit" className={btnPrimary}>Find a Ride</button>
        </form>
      </details>
    </div>
  );
}
