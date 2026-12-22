import Link from "next/link";
import { ArrowRight, Check, Crown, LocateFixed, Search } from "lucide-react";
import ActivityBar from "@/components/ActivityBar";
import InstallBanner from "@/components/InstallBanner";
import PassMock from "@/components/PassMock";
import { SiteLinks } from "@/components/SitePlaceholder";
import SiteSession from "@/components/SiteSession";
import PerksHub from "@/components/card/PerksHub";
import SuggestInput from "@/components/search/SuggestInput";
import { apiGet } from "@/lib/api";
import { DEAL_PILLS, ONE_ACCOUNT, PASS_CTAS, PASS_SEARCH } from "@/lib/pass-doc";
import { PASS_HERO, SITE_NAV as N, THREE_STEPS, TRUST_RIBBON, WHERE_TO_USE } from "@/lib/pass-site-labels";
import { filterQuery } from "@/lib/search-filters";
import { SITES } from "@/lib/site";

const chip = "press inline-flex min-h-12 shrink-0 items-center rounded-full border border-white/30 px-4 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-white";
const solid = "press inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-sm font-semibold focus-visible:outline-white";
const deals = (p: { category: string; offer: string }) => {
  const s = filterQuery(p);
  return s ? `/partners?${s}` : "/partners";
};
// Section 3 of the document has its own five names. Each opens the matching deal pill.
const WHERE = [1, 2, 3, 7, 4];

// What a visitor who is not signed in sees on the Pass home, in the order of the client's document.
export default async function VisitorHero({ apiBase }: { apiBase: string }) {
  const stats = await apiGet<{ partners: number; deals: number }>("/pass/stats", { revalidate: 60 });
  return (
    <div className="space-y-12 motion-safe:animate-rise">
      <section className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-teal-300">{PASS_HERO.tagline}</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">{PASS_HERO.title}</h1>
          <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-slate-300">{PASS_HERO.sub}</p>
          <form action="/partners" method="get" role="search" className="mt-6 [&_button[type=button]]:border-white/50 [&_button[type=button]]:text-white">
            <div className="flex flex-col gap-2 sm:flex-row">
              <SuggestInput apiBase={apiBase} id="q" label="Search deals" placeholder={PASS_SEARCH} origin={SITES.bsd.origin} />
              <button type="submit" className={`${solid} justify-center bg-teal-600 text-white hover:bg-teal-700`}><Search className="h-4 w-4" aria-hidden="true" />Search</button>
            </div>
            <p className="flex flex-wrap gap-x-5 text-sm font-semibold text-teal-300">
              <Link href="/partners?filters=1" className="inline-flex min-h-12 items-center hover:underline focus-visible:outline-white">Advanced Filters</Link>
              <a href={`${SITES.bsd.origin}/search?near=1&offer=1`} className="inline-flex min-h-12 items-center gap-1.5 hover:underline focus-visible:outline-white"><LocateFixed className="h-4 w-4" aria-hidden="true" />Near Me</a>
            </p>
          </form>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={`${SITES.bsd.origin}/account`} className={`${solid} bg-white text-slate-900 hover:bg-slate-100`}>{PASS_CTAS.pass}</a>
            <Link href="/partners" className={chip}><Crown className="mr-2 h-4 w-4 text-amber-300" aria-hidden="true" />{PASS_CTAS.deals}</Link>
            <Link href="/merchants" className={chip}>{PASS_CTAS.partner}</Link>
          </div>
        </div>
        <PassMock className="mx-auto hidden sm:block" />
      </section>

      <div className="space-y-4">
        <nav aria-label="Deals by type" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {DEAL_PILLS.map((p) => <Link key={p.label} href={deals(p)} className={chip}>{p.label}</Link>)}
        </nav>
        {/* Real numbers from the database. A zero is not worth showing. */}
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {[
            ...(stats.ok && stats.data.partners > 0 ? [[String(stats.data.partners), stats.data.partners === 1 ? "Partner Business" : "Partner Businesses"], [String(stats.data.deals), stats.data.deals === 1 ? "Community Deal" : "Community Deals"]] : []),
            ["SA1-SA34", "Coverage"],
          ].map(([n, l]) => (
            <div key={l} className="flex flex-col-reverse">
              <dt className="text-sm text-slate-300">{l}</dt>
              <dd className="font-heading text-2xl font-bold tabular-nums text-white">{n}</dd>
            </div>
          ))}
        </dl>
        <ActivityBar apiBase={apiBase} dark />
      </div>

      <section aria-labelledby="where-h">
        <h2 id="where-h" className="font-heading text-2xl font-bold text-white">{WHERE_TO_USE.title}</h2>
        <p className="mt-2 text-slate-300">{WHERE_TO_USE.tagline}</p>
        <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {WHERE_TO_USE.pills.map((p, i) => (
            <li key={p}>
              <Link href={deals(DEAL_PILLS[WHERE[i]!]!)} className="press flex min-h-14 items-center justify-between rounded-2xl bg-white/[0.06] px-4 font-semibold text-white ring-1 ring-white/15 hover:bg-white/10 focus-visible:outline-white">{p}<ArrowRight className="h-4 w-4 text-teal-300" aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
      </section>

      <PerksHub />

      <section aria-labelledby="steps-h">
        <h2 id="steps-h" className="font-heading text-2xl font-bold text-white">{THREE_STEPS.title}</h2>
        <p className="mt-2 text-slate-300">{THREE_STEPS.tagline}</p>
        <ol role="list" className="mt-4 grid gap-6 sm:grid-cols-3">
          {THREE_STEPS.steps.map((s, i) => (
            <li key={s.title}>
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-white font-bold text-slate-900">{i + 1}</span>
              <h3 className="mt-2 font-heading font-semibold text-white">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-300">{s.text}</p>
            </li>
          ))}
        </ol>
        <a href={`${SITES.bsd.origin}/account`} className={`${solid} mt-5 bg-teal-600 text-white hover:bg-teal-700`}>{THREE_STEPS.cta}</a>
      </section>

      <section aria-labelledby="trust-h">
        <h2 id="trust-h" className="font-heading text-xl font-bold text-white">{TRUST_RIBBON.title}</h2>
        <ul role="list" className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white">
          {TRUST_RIBBON.pills.map((p) => <li key={p} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-teal-300" aria-hidden="true" />{p}</li>)}
        </ul>
        <p className="mt-6 max-w-[70ch] text-slate-300"><span className="font-semibold text-white">{ONE_ACCOUNT.lead}</span> {ONE_ACCOUNT.text}</p>
        <div className="mt-4 rounded-2xl bg-white/[0.06] px-5 py-4 ring-1 ring-white/15"><SiteSession site="card" apiBase={apiBase} /></div>
      </section>

      <div className="-mx-4"><InstallBanner text="Install App for Offline Pass" /></div>

      <nav aria-label="Privilege Pass pages" className="flex flex-wrap gap-2">
        <Link href="/how-it-works" className={chip}>{N.howItWorks}</Link>
        <Link href="/calculator" className={chip}>{N.calculator}</Link>
        <Link href="/faq" className={chip}>{N.faq}</Link>
        <Link href="/contact" className={chip}>{N.contact}</Link>
        <SiteLinks />
      </nav>
    </div>
  );
}
