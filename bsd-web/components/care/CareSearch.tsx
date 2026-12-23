"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import AreaFilters from "@/components/search/AreaFilters";
import DetectZone from "@/components/search/DetectZone";
import SpeechButton from "@/components/voice/SpeechButton";
import { field, label } from "@/components/hub/ui";
import { districtOfArea } from "@/lib/areas";
import { CARE_PILLS, CARE_STATUSES, HERO, buildSearchItems, filterCare, searchCare, type CareGroup, type CareStatus, type WarmHub } from "@/lib/care";
import { ZONES } from "@/lib/content";

// Keyword search over the care services and the warm hubs, with pills, status chips and an area drawer. It all runs in the
// browser: nothing typed or chosen is sent or stored.

const chip = (on: boolean) => `press min-h-12 rounded-full px-4 text-sm font-semibold ${on ? "bg-impact-teal text-white" : "bg-slate-200 text-slate-900"}`;
const row = "-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0";

export default function CareSearch({ hubs }: { hubs: WarmHub[] }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<"" | CareGroup>("");
  const [status, setStatus] = useState<CareStatus[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const id = useId();
  const items = useMemo(() => buildSearchItems(hubs), [hubs]);
  const filtered = filterCare(items, { group, districts, status });
  const active = q.trim() !== "" || group !== "" || status.length > 0 || districts.length > 0;
  const results = q.trim() ? searchCare(filtered, q) : filtered;
  const readArea = (form: HTMLFormElement) => {
    const f = new FormData(form);
    const one = String(f.get("district") ?? "") || districtOfArea(String(f.get("area") ?? ""));
    setDistricts(one ? [one] : ZONES.find((z) => z.slug === f.get("zone"))?.districts ?? []);
  };
  return (
    <div>
      <label htmlFor={id} className="sr-only">Search care services and warm hubs</label>
      <div className="flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 shadow-sm focus-within:border-top-bar focus-within:ring-2 focus-within:ring-top-bar/20">
        <Search className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
        <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={HERO.placeholder} autoComplete="off" className="min-h-12 w-full min-w-0 bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none" />
      </div>
      <div className="mt-2 empty:hidden"><SpeechButton onText={setQ} label="Voice Search" /></div>
      <ul role="list" aria-label="Care type" className={row}>
        {CARE_PILLS.map((p) => <li key={p.value} className="shrink-0"><button type="button" aria-pressed={group === p.value} onClick={() => setGroup(p.value)} className={chip(group === p.value)}>{p.label}</button></li>)}
      </ul>
      <details className="mt-2">
        <summary className="press inline-flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold text-top-bar [&::-webkit-details-marker]:hidden"><SlidersHorizontal className="size-4" aria-hidden="true" />Filters</summary>
        <ul role="list" aria-label="Status" className="mt-1 flex flex-wrap gap-2">
          {CARE_STATUSES.map((s) => {
            const on = status.includes(s.value);
            return <li key={s.value}><button type="button" aria-pressed={on} onClick={() => setStatus(on ? status.filter((x) => x !== s.value) : [...status, s.value])} className={chip(on)}>{s.label}</button></li>;
          })}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); readArea(e.currentTarget); }} onChange={(e) => readArea(e.currentTarget)} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <AreaFilters id="cs" field={field} label={label} />
          <DetectZone />
        </form>
      </details>
      {active && (
        <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm" aria-live="polite">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-slate-700">Nothing matches that yet. Try a word like iftar, winter or drop-in.</p>
          ) : (
            <ul role="list">
              {results.map((r) => (
                <li key={r.title}>
                  <Link href={r.href} className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl px-3 py-2 hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-navy-shell">{r.title}</span>
                      <span className="block text-xs text-slate-700">{r.sub}</span>
                    </span>
                    <span className="flex shrink-0 gap-1.5 text-xs font-semibold">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-800">{r.place}</span>
                      <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-900">{r.badge}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
