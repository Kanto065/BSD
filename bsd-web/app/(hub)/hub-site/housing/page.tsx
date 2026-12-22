
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import HeroScene from "@/components/hub/HeroScene";
import { btnGhostDark, btnLight, Faq } from "@/components/hub/ui";
import { Section, tile } from "@/components/care/ui";
import SearchForm from "@/components/housing/SearchForm";
import {
  BENEFITS, CATEGORIES, COUNTERS_LABEL, FAQ_SECTION, FEATURED, HERO, SEARCH_PILLS, TOOLS_HEAD, TRUST_RIBBON,
  housingList, housingStats, placeLabel, rentLabel, searchHref,
} from "@/lib/housing-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Housing & Sublet Shield | BayConnect" };

const categories = new Map([...CATEGORIES.cards, ...SEARCH_PILLS].map((c) => [searchHref(c.params), c.label]));
const tools = [
  ["/housing/tools", "Rent and deposit calculator"],
  ["/housing/tools#g-h", "Guarantor guide"],
  ["/housing/tools#c-h", "Contract red flags"],
  ["/housing/vault", "Move-In Vault"],
  ["/housing/sublet-consent", "Sublet consent form"],
  ["/housing/energy", "EPC and heating estimate"],
  ["/housing/emergency", "Emergency stay"],
  ["/housing/help", "Shelter Cymru and Citizens Advice"],
] as const;

function HousingRow({ href, title, line }: { href: string; title: string; line?: string }) {
  const children = (
    <>
      <span className="min-w-0 font-semibold text-navy-shell">
        {title}
        {line && <span className="block truncate text-sm font-normal text-slate-600">{line}</span>}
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
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="housing" />
        <div className="mx-auto max-w-5xl">
          <h1 className="max-w-[28ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{HERO.h1}</h1>
          <p className="mt-4 max-w-[58ch] text-slate-200">{HERO.trust}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/housing/search" className={btnLight}>Search Housing</Link>
            <Link href="/housing/post" className={btnGhostDark}>Post a Room or Sublet</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <SearchForm values={{}} compact />
      </div>

      <Section title={CATEGORIES.title}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[...categories].filter(([href]) => href !== "/housing/search").map(([href, label]) => (
            <li key={href}><HousingRow href={href} title={label} /></li>
          ))}
        </ul>
      </Section>

      {(!featured.ok || items.length > 0) && (
        <Section title={FEATURED.title} tint>
          {featured.ok ? (
            <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li key={item.slug}><HousingRow href={`/housing/listing/${item.slug}`} title={item.title} line={`${rentLabel(item)} · ${placeLabel(item)}`} /></li>
              ))}
            </ul>
          ) : <p role="status" className="text-slate-700">Listings could not be loaded. Please try again shortly.</p>}
        </Section>
      )}

      <Section title={TOOLS_HEAD.title}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(([href, label]) => <li key={href}><HousingRow href={href} title={label} /></li>)}
        </ul>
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
