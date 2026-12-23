"use client";

import { useState } from "react";
import RequestForm from "@/components/care/RequestForm";
import { SponsorPacks } from "@/components/care/CareExtras";
import { primaryBtn } from "@/components/care/ui";
import { SPONSOR, sponsorsLine, type Counters } from "@/lib/care";
import type { PackView } from "@/lib/care-extras";
import Link from "next/link";

// Section 2.3: the confidential request form and the sponsor packs behind two toggle buttons. The hidden side stays
// mounted, so an unfinished request is not lost by looking at the other one.
export default function HadiyaTabs({ apiBase, packs, counters }: { apiBase: string; packs: PackView[]; counters: Counters | null }) {
  const [tab, setTab] = useState<"ask" | "give">("ask");
  const cls = (on: boolean) => `press min-h-12 flex-1 rounded-xl px-3 text-sm font-semibold ${on ? "bg-impact-teal text-white" : "bg-slate-200 text-slate-800"}`;
  return (
    <div>
      <div role="group" aria-label="Request or sponsor" className="flex gap-2">
        <button type="button" aria-pressed={tab === "ask"} className={cls(tab === "ask")} onClick={() => setTab("ask")}>Request Confidential Support (Need Help)</button>
        <button type="button" aria-pressed={tab === "give"} className={cls(tab === "give")} onClick={() => setTab("give")}>Sponsor a Hadiya Pack (Want to Help)</button>
      </div>
      <div hidden={tab !== "ask"} className="mt-5 max-w-2xl"><RequestForm apiBase={apiBase} /></div>
      <div hidden={tab !== "give"} className="mt-5">
        <p className="mb-4 max-w-[65ch] text-slate-700">{SPONSOR.promise[1]}</p>
        {!!counters?.packsTarget && <p className="font-semibold text-navy-shell">{counters.packsFunded} / {counters.packsTarget} Festive Hadiya Packs Funded</p>}
        {!!counters?.sponsors && <p className="text-sm text-slate-700">{sponsorsLine(counters.sponsors)}</p>}
        <div className="mt-4">{packs.length > 0 ? <SponsorPacks apiBase={apiBase} packs={packs} /> : <Link href="/care/sponsor" className={primaryBtn}>Sponsor a Hadiya Pack</Link>}</div>
      </div>
    </div>
  );
}
