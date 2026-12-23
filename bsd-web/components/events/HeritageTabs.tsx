"use client";

import { useState } from "react";
import { HERITAGE, type HeritageItem } from "@/lib/events";
import type { Story } from "@/lib/voice-api";

/** Section 9 on the events page: the newest heritage entry and member voice behind two tabs. */
export default function HeritageTabs({ today, voices }: { today: HeritageItem[]; voices: Story[] }) {
  const [tab, setTab] = useState<"today" | "voices">("today");
  const btn = (on: boolean) => `press min-h-12 rounded-full px-5 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-inset ring-slate-300"}`;
  return (
    <div>
      <div role="group" aria-label={HERITAGE.title} className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={tab === "today"} className={btn(tab === "today")} onClick={() => setTab("today")}>{HERITAGE.today}</button>
        <button type="button" aria-pressed={tab === "voices"} className={btn(tab === "voices")} onClick={() => setTab("voices")}>{HERITAGE.voices}</button>
      </div>
      <ul role="list" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tab === "today"
          ? today.map((i) => <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-700">{i.day}/{i.month}{i.year ? `/${i.year}` : ""}</p><p className="font-semibold text-navy-shell">{i.title}</p><p className="text-slate-800">{i.body}</p></li>)
          : voices.map((i) => <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-slate-800">&ldquo;{i.message}&rdquo;</p><p className="mt-1 text-sm text-slate-700">Member in {i.sector}</p></li>)}
        {(tab === "today" ? today : voices).length === 0 && <li className="text-slate-700">{tab === "today" ? "Heritage stories will appear here soon." : "No member stories yet."}</li>}
      </ul>
    </div>
  );
}
