"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

/** Phones only: once the big search box has scrolled off the top, a slim one slides down. `watch` is that box's id. */
export default function StickySearch({ watch, action = "/search", label = "What service are you looking for?" }: { watch: string; action?: string; label?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = document.getElementById(watch);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(!e!.isIntersecting && e!.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);
  return (
    <form action={action} method="get" role="search" aria-label="Quick search" inert={!on} className={`fixed inset-x-0 top-0 z-30 flex gap-2 border-b border-slate-200 bg-white p-2 shadow-sm motion-safe:transition-transform motion-safe:duration-200 sm:hidden ${on ? "" : "-translate-y-full"}`}>
      <label htmlFor="sticky-q" className="sr-only">{label}</label>
      <input id="sticky-q" name="q" type="search" maxLength={100} placeholder={label} className="min-h-12 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base" />
      <button type="submit" aria-label="Search" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-brand-blue text-white"><Search className="h-5 w-5" aria-hidden="true" /></button>
    </form>
  );
}
