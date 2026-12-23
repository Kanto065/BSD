"use client";

import { useState } from "react";
import DetectZone from "@/components/search/DetectZone";
import { card } from "@/components/care/ui";
import { field, label } from "@/components/hub/ui";
import { mapsLink, type WarmHub } from "@/lib/care";
import { RADIUS_CHOICES, milesBetweenDistricts } from "@/lib/near-api";
import { ALL_DISTRICTS } from "@/lib/search-filters";

// Near Me for warm hubs. Distances run between the centres of postcode areas, because a hub is stored with its area only.
export default function HubFinder({ hubs }: { hubs: WarmHub[] }) {
  const [at, setAt] = useState("");
  const [miles, setMiles] = useState(10);
  const list = hubs
    .map((h) => ({ ...h, away: at ? milesBetweenDistricts(at, h.district) : null }))
    .filter((h) => !at || (h.away !== null && h.away <= miles))
    .sort((a, b) => (a.away ?? 0) - (b.away ?? 0));
  const read = (form: HTMLFormElement) => {
    const f = new FormData(form);
    setAt(String(f.get("district") ?? ""));
    setMiles(Number(f.get("miles")));
  };
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); read(e.currentTarget); }} onChange={(e) => read(e.currentTarget)} className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
        <div><label className={label} htmlFor="hf-d">My postcode area</label><select id="hf-d" name="district" className={field} defaultValue=""><option value="">All areas</option>{ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
        <div><label className={label} htmlFor="hf-m">Near Me Radius</label><select id="hf-m" name="miles" className={field} defaultValue={10}>{RADIUS_CHOICES.map((r) => <option key={r.miles} value={r.miles}>{r.label}</option>)}</select></div>
        <DetectZone label="Near Me" />
      </form>
      <div aria-live="polite">
        {list.length === 0 && <p className={`${card} text-slate-700`}>No warm hub within {miles} mile{miles === 1 ? "" : "s"} of {at}. Try a wider radius.</p>}
        <ul role="list" className="space-y-3">
          {list.map((h) => (
            <li key={h.name} className={card}>
              <h2 className="font-heading text-lg font-bold text-navy-shell">{h.name}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-800">{h.location}{h.district && !h.location.includes(h.district) ? ` (${h.district})` : ""}{h.away !== null && ` · ${h.away < 1 ? "in your area" : `about ${Math.round(h.away)} mi`}`}</p>
              <p className="mt-1 text-slate-700">{h.services}</p>
              <a href={mapsLink(`${h.name} ${h.location} Swansea`)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2">Open in Google Maps</a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
