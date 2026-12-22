"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { PERKS } from "@/lib/pass-doc";
import { SITES } from "@/lib/site";

export default function PerksHub() {
  const [who, setWho] = useState<"student" | "newcomer">("student");
  return (
    <section aria-labelledby="perks-h">
      <h2 id="perks-h" className="font-heading text-2xl font-bold text-white">{PERKS.title}</h2>
      <p className="mt-2 text-slate-300">{PERKS.tagline}</p>
      <div role="group" aria-label="Show perks for" className="mt-4 grid gap-2 sm:grid-cols-2">
        {(["student", "newcomer"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={`press min-h-14 rounded-2xl px-4 text-sm font-bold focus-visible:outline-white ${who === k ? "bg-white text-slate-900" : "text-white ring-1 ring-white/30 hover:bg-white/10"}`}>{PERKS[k]}</button>
        ))}
      </div>
      <ul role="list" aria-live="polite" className="mt-4 grid gap-3 sm:grid-cols-3">
        {PERKS.cards.filter((c) => c[who]).map((c) => (
          <li key={c.title} className="flex flex-col rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/15 motion-safe:animate-swap-in">
            <h3 className="font-heading font-semibold text-white">{c.title}</h3>
            <p className="mt-1 flex-1 text-sm text-slate-300">{c.text}</p>
            <a href={c.href} className="mt-2 inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-teal-300 hover:underline focus-visible:outline-white">{c.cta}<ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-900 p-4">
        <p className="font-semibold text-white">{PERKS.banner}</p>
        <a href={`${SITES.bsd.origin}/account`} className="press inline-flex min-h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-teal-900 focus-visible:outline-white">{PERKS.verify}</a>
      </div>
    </section>
  );
}
