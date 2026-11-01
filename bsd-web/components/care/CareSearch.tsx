"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { HERO, buildSearchItems, searchCare, type WarmHub } from "@/lib/care";

// Simple keyword search over the care services and the warm hubs. No server call, nothing typed is stored.

export default function CareSearch({ hubs }: { hubs: WarmHub[] }) {
  const [q, setQ] = useState("");
  const id = useId();
  const items = useMemo(() => buildSearchItems(hubs), [hubs]);
  const results = searchCare(items, q);
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">Search care services and warm hubs</label>
      <div className="flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 shadow-sm focus-within:border-top-bar focus-within:ring-2 focus-within:ring-top-bar/20">
        <Search className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={HERO.placeholder}
          autoComplete="off"
          className="min-h-12 w-full bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
      </div>
      {q.trim() !== "" && (
        <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm" aria-live="polite">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-slate-700">Nothing matches that yet. Try a word like iftar, winter or drop-in.</p>
          ) : (
            <ul role="list">
              {results.map((r) => (
                <li key={r.title}>
                  <Link href={r.href} className="flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-slate-50">
                    <span>
                      <span className="block text-sm font-semibold text-navy-shell">{r.title}</span>
                      <span className="block text-xs text-slate-700">{r.sub}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900">{r.badge}</span>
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
