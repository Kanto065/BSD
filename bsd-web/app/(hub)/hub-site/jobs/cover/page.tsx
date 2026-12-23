import type { Metadata } from "next";
import { SubPage, h2c } from "@/components/hub/ui";
import { CoverBoard, CoverPost, Swaps, type Cover } from "@/components/jobs/Cover";
import CoverBadges from "@/components/jobs/CoverBadges";
import { apiGet, publicApiBase } from "@/lib/api";
import { COVER_COPY } from "@/lib/jobs-extras";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${COVER_COPY.title} | BayConnect Jobs` };

export default async function Page() {
  const res = await apiGet<{ items: Cover[] }>("/jobs/cover");
  const apiBase = publicApiBase();
  return (
    <SubPage back="Back to Jobs" backHref="/jobs" title={COVER_COPY.title} lead={COVER_COPY.tagline}>
      <CoverBadges />
      <section aria-labelledby="open-h" className="mt-8">
        <h2 id="open-h" className={`${h2c} mb-4`}>Open Community Cover</h2>
        {res.ok ? <CoverBoard apiBase={apiBase} items={res.data.items} /> : <p role="status" className="text-slate-700">Cover requests could not be loaded. Please try again shortly.</p>}
      </section>
      <section id="swaps" aria-labelledby="swaps-h" className="mt-10 scroll-mt-24">
        <h2 id="swaps-h" className={h2c}>Internal Swap</h2>
        <p className="mb-4 mt-1 text-slate-700">Swap a shift with a colleague. Only registered staff of the same workplace can see it.</p>
        <Swaps apiBase={apiBase} />
      </section>
      <section aria-labelledby="post-h" className="mt-10">
        <h2 id="post-h" className={`${h2c} mb-4`}>Request cover</h2>
        <CoverPost apiBase={apiBase} />
      </section>
    </SubPage>
  );
}
