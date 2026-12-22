
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import ListingResults from "@/components/housing/ListingResults";
import SmartTools from "@/components/housing/SmartTools";
import BlurText from "@/components/rb/BlurText";
import StickySearch from "@/components/search/StickySearch";
import HeroScene from "@/components/hub/HeroScene";
import { btnGhostDark, btnLight, btnOutline, btnPrimary, Faq } from "@/components/hub/ui";
import { Section, tile } from "@/components/care/ui";
import SearchForm from "@/components/housing/SearchForm";
import {
  BENEFITS, CATEGORIES, COUNTERS_LABEL, FAQ_SECTION, FEATURED, HERO, ROOMMATES, SEARCH_PILLS, SHORTCUTS, SUPPORT_TILES, TOOLS_HEAD, TRAITS, TRUST_RIBBON,
  housingList, housingStats, searchHref,
} from "@/lib/housing-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Housing & Sublet Shield | BayConnect" };

const categories = new Map([...CATEGORIES.cards, ...SEARCH_PILLS].map((c) => [searchHref(c.params), c.label]));
function HousingRow({ href, title, line }: { href: string; title: string; line?: string }) {
  const children = (
    <>
      <span className="min-w-0 font-semibold text-navy-shell">
        {title}
        {line && <span className="block text-sm font-normal text-slate-600">{line}</span>}
      </span>
      <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
    </>
  );
  const className = `${tile} hover:border-top-bar`;
  return href.startsWith("https://") ? <a href={href} className={className}>{children}</a> : <Link href={href} className={className}>{children}</Link>;
}

export default async function Page() {
  const [stats, featured] = await Promise.all([housingStats(), housingList({ sort: "newest" })]);
  const items = featured.ok ? featured.data.items.slice(0, 6) : [];

  return (
    <main>
      <StickySearch watch="housing-search" action="/housing/search" label="Search housing" />
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="housing" />
        <div className="mx-auto max-w-5xl">
          <BlurText as="h1" text={HERO.h1} trigger="load" delay={50} className="max-w-[28ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl" />
          <p className="mt-4 max-w-[58ch] text-slate-200">{HERO.trust}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/housing/search" className={btnLight}>Search Housing</Link>
            <Link href="/housing/post" className={btnGhostDark}>Post a Room or Sublet</Link>
          </div>
        </div>
      </section>

      <div id="housing-search" className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <SearchForm values={{}} compact />
        <nav aria-label="Shortcuts" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {SHORTCUTS.map((x) => <Link key={x.label} href={x.href} className="press inline-flex min-h-12 shrink-0 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell hover:border-top-bar">{x.label}</Link>)}
        </nav>
      </div>

      <Section title={CATEGORIES.title}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[...categories].filter(([href]) => href !== "/housing/search").map(([href, label]) => (
            <li key={href}><HousingRow href={href} title={label} /></li>
          ))}
        </ul>
      </Section>

      {(!featured.ok || items.length > 0) && (
        <Section title={FEATURED.title} sub={FEATURED.tagline} tint>
          {featured.ok ? (
            <>
              <ListingResults items={items} filters={{}} />
              <Link href="/housing/search" className={`${btnOutline} mt-5`}>Search Verified Housing</Link>
            </>
          ) : <p role="status" className="text-slate-700">Listings could not be loaded. Please try again shortly.</p>}
        </Section>
      )}

      <Section title={ROOMMATES.title} sub={ROOMMATES.tagline}>
        <ul role="list" className="flex flex-wrap gap-2">
          {Object.entries(TRAITS).map(([k, name]) => <li key={k}><Link href={`/housing/roommates?trait=${k}`} className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell hover:border-top-bar">{name}</Link></li>)}
        </ul>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href="/housing/roommates" className={btnPrimary}>{ROOMMATES.find}</Link>
          <Link href="/housing/roommates" className={btnOutline}>{ROOMMATES.create}</Link>
        </div>
      </Section>

      <Section title={SUPPORT_TILES.title} sub={SUPPORT_TILES.tagline} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORT_TILES.tiles.map((x) => <li key={x.label}><HousingRow href={x.href} title={x.label} line={x.line} /></li>)}
        </ul>
      </Section>

      <Section title={TOOLS_HEAD.title} sub={TOOLS_HEAD.tagline}>
        <SmartTools />
      </Section>

      <Section title={TRUST_RIBBON.title} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TRUST_RIBBON.pills.map((label) => (
            <li key={label} className="flex items-center gap-2 font-semibold text-navy-shell">
              <Check className="size-5 shrink-0 text-teal-700" aria-hidden="true" />{label}
            </li>
          ))}
        </ul>
        {stats.ok && (stats.data.listings > 0 || stats.data.verifiedHosts > 0) && (
          <p className="mt-4 text-sm text-slate-700">
            {stats.data.listings} {COUNTERS_LABEL.listings} | {stats.data.verifiedHosts} {COUNTERS_LABEL.hosts}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/housing/safety" className="press inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2">How Shield Protects You</Link>
          <Link href="/housing/safety#report-fraud" className="press inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2">Report Fraud</Link>
        </div>
      </Section>

      <Section title={FAQ_SECTION.title}>
        <Faq items={FAQ_SECTION.items.map(({ q, a }) => ({ q, a: a.join(" ") }))} />
      </Section>

      <Section title={BENEFITS.title} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.cards.map((c) => <li key={c.href}><HousingRow href={c.href} title={c.title} /></li>)}
        </ul>
      </Section>
    </main>
  );
}
