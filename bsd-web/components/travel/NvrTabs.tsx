"use client";

import { useState } from "react";
import { card } from "@/components/hub/ui";
import { COPY, NVR_TABS } from "@/lib/travel";

export default function NvrTabs({ verified, feeNote }: { verified: string; feeNote: string }) {
  const [key, setKey] = useState<(typeof NVR_TABS)[number]["key"]>("docs");
  const tab = NVR_TABS.find((t) => t.key === key)!;
  return (
    <div>
      <div role="tablist" aria-label="Bangladesh travel guide" className="flex gap-2 overflow-x-auto pb-1">
        {NVR_TABS.map((t) => (
          <button key={t.key} role="tab" id={`nvr-${t.key}`} aria-selected={key === t.key} aria-controls="nvr-panel" type="button" onClick={() => setKey(t.key)}
            className={`press min-h-12 shrink-0 rounded-full px-4 text-sm font-semibold ${key === t.key ? "bg-top-bar text-white" : "bg-slate-200 text-slate-800"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="nvr-panel" aria-labelledby={`nvr-${key}`} className={`${card} mt-3`}>
        <ul role="list" className="space-y-1 text-slate-800">{tab.lines.map((l) => <li key={l}>• {l}</li>)}</ul>
        <p className="mt-3 text-slate-700">{tab.note}</p>
        {key === "docs" && <p className="mt-2 text-slate-700">{feeNote}</p>}
        <p className="mt-3 text-sm font-semibold text-slate-900">ℹ️ Consular & NVR Guidance Last Verified: {verified} | Official Source: High Commission</p>
      </div>
      <p role="note" className="mt-3 rounded-xl border-2 border-amber-600 bg-amber-50 p-3 text-sm font-semibold text-amber-950">⚠️ {COPY.consular}</p>
    </div>
  );
}
