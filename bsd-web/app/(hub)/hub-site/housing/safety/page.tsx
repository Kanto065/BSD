import type { Metadata } from "next";
import Link from "next/link";
import { ANTI_SCAM_BANNER, HERO, SHIELD } from "@/lib/housing-api";

export const metadata: Metadata = { title: "Housing Safety Guide | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-heading text-3xl font-bold text-navy-shell">Housing Safety Guide</h1>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-950 ring-1 ring-amber-300">{HERO.trust}</p>
        <p className="mt-2 text-slate-800">{ANTI_SCAM_BANNER}</p>
      </div>
      <section aria-labelledby="s-h">
        <h2 id="s-h" className="font-heading text-xl font-bold text-navy-shell">{SHIELD.title}</h2>
        <ul role="list" className="mt-3 grid gap-3 sm:grid-cols-2">
          {SHIELD.cards.map((c) => <li key={c.title} className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-navy-shell">{c.title}</h3><p className="mt-1 text-sm text-slate-800">{c.body}</p></li>)}
        </ul>
      </section>
      <section aria-labelledby="r-h" id="report-fraud">
        <h2 id="r-h" className="font-heading text-xl font-bold text-navy-shell">Report Fraud</h2>
        <p className="mt-2 text-slate-800">Open any listing and use Report. Once 3 independent reports are flagged, the post is automatically sent to moderation. For anything else, contact the helpdesk.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/housing/search" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white">Find a listing to report</Link>
          <Link href="/housing/help" className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 bg-white px-6 font-semibold text-navy-shell">Help and signposts</Link>
        </div>
      </section>
    </main>
  );
}
