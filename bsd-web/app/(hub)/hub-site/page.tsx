import Link from "next/link";
import SiteSession from "@/components/SiteSession";
import MyBayConnectPreview from "@/components/hub/MyBayConnectPreview";
import { publicApiBase } from "@/lib/api";
import { MODULES, TIERS } from "@/lib/hub";
import { SITES } from "@/lib/site";

// Rendered per request so the browser gets the API address of the running deployment.
export const dynamic = "force-dynamic";

const card = "card-lift flex min-h-12 flex-col justify-center rounded-xl border border-slate-200 bg-white p-4 hover:border-top-bar focus-visible:outline-top-bar";

export default function Page() {
  const apiBase = publicApiBase();
  return (
    <main>
      <section className="bg-navy-shell px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-5xl">
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">{SITES.hub.name}</h1>
          {/* CLIENT-REVIEW: the tagline is the spec's ecosystem principle, the sentence after it is ours. */}
          <p className="mt-3 text-lg font-medium text-teal-300">One Account. One Pass. One Dashboard.</p>
          <p className="mt-2 max-w-[55ch] text-slate-200">Twelve hubs for South Wales, from housing and jobs to events and volunteering.</p>
          <div className="mt-6 max-w-md rounded-2xl bg-white/[0.06] px-5 py-4 ring-1 ring-white/15">
            <SiteSession site="hub" apiBase={apiBase} />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
        {TIERS.map((tier, n) => (
          <section key={tier} aria-labelledby={`tier-${n}`}>
            <h2 id={`tier-${n}`} className="font-heading text-sm font-bold tracking-wide text-top-bar">{tier}</h2>
            <ul role="list" className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.filter((m) => m.tier === tier).map((m) => (
                <li key={m.code}>
                  {m.external ? (
                    <a href={m.href} className={card}>
                      <span className="font-semibold text-navy-shell">{m.name}</span>
                      <span className="mt-1 text-sm text-slate-600">{m.line}</span>
                    </a>
                  ) : (
                    <Link href={m.href} className={card}>
                      <span className="font-semibold text-navy-shell">{m.name}</span>
                      <span className="mt-1 text-sm text-slate-600">{m.line}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {/* Section 7: between Section 6 and Section 8 */}
      <MyBayConnectPreview apiBase={apiBase} />
    </main>
  );
}
