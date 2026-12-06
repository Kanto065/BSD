import HeroScene from "@/components/hub/HeroScene";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import SearchForm from "@/components/housing/SearchForm";
import { ListingGrid } from "@/components/housing/ListingCard";
import {
  BENEFITS, CATEGORIES, COUNTERS_LABEL, FAQ_SECTION, FEATURED, FINAL_CTA, HERO, SEARCH_PILLS, SHIELD, TOOLS_HEAD, TRUST_RIBBON,
  housingList, housingStats, searchHref,
} from "@/lib/housing-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Housing & Sublet Shield | BayConnect" };

const pill = "press inline-flex min-h-12 shrink-0 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell hover:border-top-bar";
const h2 = "font-heading text-2xl font-bold tracking-tight text-navy-shell";

export default async function Page() {
  const [stats, featured] = await Promise.all([housingStats(), housingList({ sort: "newest" })]);
  const items = featured.ok ? featured.data.items.slice(0, 6) : [];
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-10 text-white sm:py-14">
        <HeroScene mod="housing" />
        <div className="mx-auto max-w-5xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-sky-200"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{HERO.pill}</p>
          <p className="mt-3 text-lg font-semibold">{HERO.slogan}</p>
          <h1 className="mt-2 max-w-[28ch] font-heading text-3xl font-semibold tracking-tight sm:text-5xl">{HERO.h1}</h1>
          <p className="mt-3 max-w-[60ch] text-slate-300">{HERO.sub}</p>
          <p role="note" className="mt-4 max-w-[60ch] rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white ring-1 ring-white/15">{HERO.trust}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/housing/search" className="press inline-flex min-h-12 items-center rounded-full bg-white px-6 font-semibold text-navy-shell">Search Housing</Link>
            <Link href="/housing/post" className="press inline-flex min-h-12 items-center rounded-full bg-sky-400 px-6 font-semibold text-navy-shell hover:bg-sky-300">Post Room/Sublet</Link>
            <Link href="/housing/safety" className="press inline-flex min-h-12 items-center rounded-full border border-white px-6 font-semibold text-white">How Shield Protects You</Link>
            <Link href="/housing/safety#report-fraud" className="press inline-flex min-h-12 items-center rounded-full border border-white px-6 font-semibold text-white">Report Fraud</Link>
          </div>
          <p className="mt-5 max-w-[60ch] text-sm text-slate-300">{HERO.oneAccount}</p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-label="Search">
          <SearchForm values={{}} compact />
          <ul role="list" className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {SEARCH_PILLS.map((p) => <li key={p.label}><Link href={searchHref(p.params)} className={pill}>{p.label}</Link></li>)}
          </ul>
          <p className="mt-4 text-sm font-semibold text-slate-800">
            {stats.ok ? `${stats.data.listings} ${COUNTERS_LABEL.listings} | ${stats.data.verifiedHosts} ${COUNTERS_LABEL.hosts} | ${COUNTERS_LABEL.coverage}` : COUNTERS_LABEL.coverage}
          </p>
          <ul role="list" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-800">
            {["Zero-Advance Scam Protection", "UK Tenancy & TDS Compliant", "Verified SA1–SA34 Postcodes", "Encrypted In-App Chat"].map((t) => <li key={t}>✓ {t}</li>)}
          </ul>
        </section>

        <section aria-labelledby="cat-h">
          <h2 id="cat-h" className={h2}>{CATEGORIES.title}</h2>
          <p className="mt-1 text-slate-700">{CATEGORIES.tagline}</p>
          <ul role="list" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORIES.cards.map((c) => <li key={c.label}><Link href={searchHref(c.params)} className="card-lift flex min-h-16 items-center rounded-xl border border-slate-200 bg-white p-4 font-semibold text-navy-shell">{c.label}</Link></li>)}
          </ul>
        </section>

        <section aria-labelledby="shield-h">
          <h2 id="shield-h" className={h2}>{SHIELD.title}</h2>
          <p className="mt-1 text-slate-700">{SHIELD.tagline}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2">
            {SHIELD.cards.map((c) => <li key={c.title} className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-navy-shell">{c.title}</h3><p className="mt-1 text-sm text-slate-800">{c.body}</p></li>)}
          </ul>
        </section>

        <section aria-labelledby="feat-h">
          <h2 id="feat-h" className={h2}>{FEATURED.title}</h2>
          <p className="mt-1 text-slate-700">{FEATURED.tagline}</p>
          <div className="mt-4">
            {items.length ? <ListingGrid items={items} /> : <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">{featured.ok ? "No listings yet. Be the first to post a room or sublet." : "Listings could not be loaded. Please try again shortly."}</p>}
          </div>
        </section>

        <section aria-labelledby="ben-h">
          <h2 id="ben-h" className={h2}>{BENEFITS.title}</h2>
          <p className="mt-1 text-slate-700">{BENEFITS.tagline}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.cards.map((c) => (
              <li key={c.title} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-navy-shell">{c.title}</h3>
                <p className="mt-1 flex-1 text-sm text-slate-800">{c.body}</p>
                {c.href.startsWith("http") ? <a href={c.href} className={`${pill} mt-3 self-start`}>{c.cta}</a> : <Link href={c.href} className={`${pill} mt-3 self-start`}>{c.cta}</Link>}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tools-h">
          <h2 id="tools-h" className={h2}>{TOOLS_HEAD.title}</h2>
          <p className="mt-1 text-slate-700">{TOOLS_HEAD.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/housing/tools" className={pill}>Rent and deposit calculator</Link>
            <Link href="/housing/tools#g-h" className={pill}>Guarantor guide</Link>
            <Link href="/housing/tools#c-h" className={pill}>Contract red flags</Link>
            <Link href="/housing/vault" className={pill}>Move-In Vault</Link>
            <Link href="/housing/sublet-consent" className={pill}>Sublet consent form</Link>
            <Link href="/housing/energy" className={pill}>EPC and heating estimate</Link>
            <Link href="/housing/emergency" className={pill}>Emergency stay</Link>
            <Link href="/housing/help" className={pill}>Shelter Cymru and Citizens Advice</Link>
          </div>
        </section>

        <section aria-labelledby="faq-h">
          <h2 id="faq-h" className={h2}>{FAQ_SECTION.title}</h2>
          <p className="mt-1 text-slate-700">{FAQ_SECTION.tagline}</p>
          <div className="mt-4 space-y-2">
            {FAQ_SECTION.items.map((f) => (
              <details key={f.q} className="rounded-xl border border-slate-200 bg-white px-4">
                <summary className="flex min-h-12 cursor-pointer items-center py-2 font-semibold text-navy-shell">{f.q}</summary>
                <div className="space-y-1 pb-4 text-slate-800">{f.a.map((a) => <p key={a}>{a}</p>)}</div>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="cta-h" className="rounded-2xl bg-navy-shell p-6 text-white sm:p-8">
          <h2 id="cta-h" className="font-heading text-2xl font-bold">{FINAL_CTA.title}</h2>
          <p className="mt-1">{FINAL_CTA.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {FINAL_CTA.buttons.map((b, i) => <Link key={b.label} href={b.href} className={`press inline-flex min-h-12 items-center rounded-full px-6 font-semibold ${i === 0 ? "bg-amber-500 text-slate-950" : "border border-white text-white"}`}>{b.label}</Link>)}
          </div>
        </section>

        <section aria-labelledby="rib-h">
          <h2 id="rib-h" className="font-heading text-lg font-bold text-navy-shell">{TRUST_RIBBON.title}</h2>
          <ul role="list" className="mt-3 flex flex-wrap gap-2">
            {TRUST_RIBBON.pills.map((p) => <li key={p} className="rounded-full bg-green-50 px-3 py-1.5 text-sm font-semibold text-green-900 ring-1 ring-green-300">✓ {p}</li>)}
          </ul>
        </section>
      </div>
    </main>
  );
}
