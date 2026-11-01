import Link from "next/link";
import SiteSession from "@/components/SiteSession";
import { SiteLinks } from "@/components/SitePlaceholder";
import { PASS_HERO, PUBLIC_LABELS as T, SITE_NAV as N, THREE_STEPS, TRUST_RIBBON, WHERE_TO_USE } from "@/lib/pass-site-labels";
import { SITES } from "@/lib/site";

const chip = "inline-flex min-h-12 items-center rounded-full border border-white/30 px-4 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-white";

// What a visitor who is not signed in sees on the Pass home: the hero in the client's words, the places a pass works,
// the three steps, the trust ribbon and links to the public pages.
export default function VisitorHero({ apiBase }: { apiBase: string }) {
  return (
    <div className="motion-safe:animate-rise">
      <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-300 ring-1 ring-white/15">{PASS_HERO.tagline}</p>
      <h1 className="mt-5 text-4xl font-bold tracking-tight text-white">{PASS_HERO.title}</h1>
      <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-slate-300">{PASS_HERO.sub}</p>
      <div className="mt-6 rounded-2xl bg-white/[0.06] px-5 py-4 ring-1 ring-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        <SiteSession site="card" apiBase={apiBase} />
      </div>
      <nav aria-label="Privilege Pass pages" className="mt-6 flex flex-wrap gap-2">
        <Link href="/partners" className="inline-flex min-h-12 items-center rounded-full bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-500 focus-visible:outline-white">{T.heroCta}</Link>
        <Link href="/how-it-works" className={chip}>{N.howItWorks}</Link>
        <Link href="/calculator" className={chip}>{N.calculator}</Link>
        <Link href="/merchants" className={chip}>{N.merchants}</Link>
        <Link href="/faq" className={chip}>{N.faq}</Link>
        <Link href="/contact" className={chip}>{N.contact}</Link>
      </nav>

      <section aria-labelledby="where-h" className="mt-10">
        <h2 id="where-h" className="font-heading text-xl font-bold text-white">{WHERE_TO_USE.title}</h2>
        <p className="mt-1 text-sm text-slate-300">{WHERE_TO_USE.tagline}</p>
        <ul role="list" className="mt-3 flex flex-wrap gap-2">
          {WHERE_TO_USE.pills.map((p) => (
            <li key={p}>
              <Link href="/partners" className={chip}>{p}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps-h" className="mt-10">
        <h2 id="steps-h" className="font-heading text-xl font-bold text-white">{THREE_STEPS.title}</h2>
        <p className="mt-1 text-sm text-slate-300">{THREE_STEPS.tagline}</p>
        <ol role="list" className="mt-3 grid gap-3 sm:grid-cols-3">
          {THREE_STEPS.steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white/[0.06] px-4 py-4 ring-1 ring-white/15">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-300">Step {i + 1}</p>
              <h3 className="mt-1 font-heading font-semibold text-white">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-300">{s.text}</p>
            </li>
          ))}
        </ol>
        <a href={`${SITES.bsd.origin}/account`} className="mt-4 inline-flex min-h-12 items-center rounded-full bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-500 focus-visible:outline-white">
          {THREE_STEPS.cta}
        </a>
      </section>

      <section aria-labelledby="trust-h" className="mt-10 rounded-2xl bg-white/[0.06] px-5 py-5 ring-1 ring-white/15">
        <h2 id="trust-h" className="font-heading text-lg font-semibold text-white">{TRUST_RIBBON.title}</h2>
        <ul role="list" className="mt-3 flex flex-wrap gap-2">
          {TRUST_RIBBON.pills.map((p) => (
            <li key={p} className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-white ring-1 ring-white/20">
              <span aria-hidden="true">✓ </span>
              {p}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <SiteLinks />
      </div>
    </div>
  );
}
