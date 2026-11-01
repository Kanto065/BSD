"use client";

import { useState } from "react";
import { A, field } from "@/components/hub/ui";
import { SEARCH_INDEX, searchTravel } from "@/lib/travel";

// The search box and the swipe row of action chips. A plain keyword match over a small list, no AI and no outside service.

export default function TravelSearch() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ label: string; href: string }[] | null>(null);
  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setHits(searchTravel(q));
        }}
        className="flex gap-2"
      >
        <label className="sr-only" htmlFor="travel-q">Search travel guides</label>
        <input id="travel-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Heathrow Bus, BRP Setup, NVR Form, Ride Share..." className={`${field} mt-0`} autoComplete="off" />
        <button type="submit" className="press min-h-12 shrink-0 rounded-full bg-white px-5 font-semibold text-navy-shell">Search</button>
      </form>
      {hits && (
        <div role="status" className="mt-3 rounded-xl bg-white p-3 text-slate-900">
          {hits.length === 0 ? <p>Nothing matched. Try a word like Heathrow, BRP, NVR or ride.</p> : (
            <ul role="list">{hits.map((h) => <li key={h.label}><A href={h.href} className="flex min-h-12 items-center font-semibold text-top-bar underline">{h.label}</A></li>)}</ul>
          )}
        </div>
      )}
      <ul role="list" aria-label="Quick links" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {SEARCH_INDEX.map((c) => (
          <li key={c.label} className="shrink-0">
            <A href={c.href} className="press inline-flex min-h-12 items-center rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/30">{c.label}</A>
          </li>
        ))}
      </ul>
    </div>
  );
}
