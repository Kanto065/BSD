"use client";

import { useEffect, useState } from "react";
import { Activity, Pause, Play } from "lucide-react";
import { activityText, type ActivityItem } from "@/lib/activity";

// Thin line with the latest real activity, changing every 5 seconds. It has a pause button, stays still for people who
// ask for less motion, and shows nothing at all when there is nothing to report.
export default function ActivityBar({ apiBase, dark = false }: { apiBase: string; dark?: boolean }) {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
    fetch(`${apiBase}/pass/activity`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: ActivityItem[] }) => setItems(d.items ?? []))
      .catch(() => undefined);
  }, [apiBase]);
  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 5000);
    return () => clearInterval(t);
  }, [paused, items.length]);

  const item = items[i];
  if (!item) return null;
  return (
    <div className={dark ? "rounded-xl bg-white/[0.06] text-slate-100 ring-1 ring-white/15" : "border-b border-slate-200 bg-slate-50 text-slate-800"}>
      <div className="mx-auto flex min-h-12 max-w-6xl items-center gap-2 px-4 text-sm sm:px-6">
        <Activity className={`h-4 w-4 shrink-0 ${dark ? "text-teal-300" : "text-brand-teal-dark"}`} aria-hidden="true" />
        <p key={i} className="min-w-0 flex-1 truncate motion-safe:animate-swap-in">{activityText(item)}</p>
        {items.length > 1 && (
          <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play activity" : "Pause activity"} className="-mr-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}
