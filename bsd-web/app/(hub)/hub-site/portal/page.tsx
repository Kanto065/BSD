
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import HeroScene from "@/components/hub/HeroScene";
import { btnGhostDark, btnLight, btnPrimary, Faq, field, label } from "@/components/hub/ui";
import { Section, tile } from "@/components/care/ui";
import BinDay from "@/components/portal/BinDay";
import ExtraCards from "@/components/portal/ExtraCards";
import PortalGateways from "@/components/portal/PortalGateways";
import AreaFilters from "@/components/search/AreaFilters";
import { cleanDistrict, districtOfArea } from "@/lib/areas";
import { zoneOfDistrict } from "@/lib/search-filters";
import GatewayPathways from "@/components/portal/GatewayPathways";
import GatewayVoiceSearch from "@/components/portal/GatewayVoiceSearch";
import WhatsAppButton from "@/components/portal/WhatsAppButton";
import { apiGet, publicApiBase } from "@/lib/api";
import {
  ECOSYSTEM, FAQ, GDPR_NOTICE, HELP_TITLE, HERO, JOURNEY, PILLS, SEARCH, SUPPORT, UTILITIES, visibleCounters,
} from "@/lib/portal";
import { getCounters, getZones, type GuidePage } from "@/lib/portal-api";

export const dynamic = "force-dynamic";

function PortalRow({ href, title, line, newTab = false }: { href: string; title: string; line?: string; newTab?: boolean }) {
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
  return /^https?:/.test(href)
    ? <a href={href} className={className} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener noreferrer" : undefined}>{children}</a>
    : <Link href={href} className={className}>{children}</Link>;
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const filters = new URLSearchParams();
  for (const key of ["q", "category", "zone"]) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) filters.set(key, value.trim());
  }
  // The guides are kept by zone, so a postcode or an area from the drawer picks its zone.
  const text = (k: string) => (typeof params[k] === "string" ? params[k] : undefined);
  const area = text("area");
  const district = cleanDistrict(text("district"));
  const place = district || districtOfArea(area);
  if (place) filters.set("zone", zoneOfDistrict(place)?.slug ?? "");
  const query = filters.toString();
  const [guides, zones, counters] = await Promise.all([
    apiGet<GuidePage>(`/portal/guides${query ? `?${query}` : ""}`),
    getZones(),
    getCounters(),
  ]);
  const stats = counters.ok && Object.values(counters.data).some((value) => value !== null && value > 0)
    ? visibleCounters(counters.data)
    : [];
  const apiBase = publicApiBase();
  const zoneName = (slug: string | null) => (zones.ok && zones.data.zones.find((z) => z.slug === slug)?.name) || "";

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="portal" />
        <div className="mx-auto max-w-5xl">
          <h1 className="max-w-[22ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{HERO.h1}</h1>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/portal/checklist" className={btnLight}>{HERO.primaryCta}</Link>
            <a href="#pathways" className={btnGhostDark}>Choose a Pathway</a>
          </div>
        </div>
      </section>

      <section id="pathways" aria-labelledby="pathways-h" className="scroll-mt-24">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <h2 id="pathways-h" className="font-heading text-2xl font-bold text-navy-shell">{HELP_TITLE}</h2>
          <div className="mt-5"><GatewayPathways apiBase={apiBase} /></div>
        </div>
      </section>

      <section id="guides" aria-labelledby="guides-h" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <h2 id="guides-h" className="font-heading text-2xl font-bold text-navy-shell">Search the guides</h2>
          <form action="/portal#guides" method="get" role="search" aria-labelledby="guides-h" className="mt-5 space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Search the guides</span>
                <input type="search" name="q" defaultValue={filters.get("q") ?? ""} placeholder={SEARCH.placeholder} className="min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base" />
              </label>
              <button type="submit" className={btnPrimary}>Search</button>
              <GatewayVoiceSearch />
            </div>
            <div className="flex flex-wrap gap-2">
              <label>
                <span className="sr-only">Filter guides</span>
                <select name="category" defaultValue={filters.get("category") ?? ""} className="min-h-12 rounded-lg border border-slate-300 bg-white px-3 text-base">
                  {PILLS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </label>
              {zones.ok && zones.data.zones.length > 0 && (
                <label>
                  <span className="sr-only">{SEARCH.zoneLabel}</span>
                  <select name="zone" defaultValue={filters.get("zone") ?? ""} className="min-h-12 rounded-lg border border-slate-300 bg-white px-3 text-base">
                    <option value="">{SEARCH.allZones}</option>
                    {zones.data.zones.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
                  </select>
                </label>
              )}
            </div>
            <details open={Boolean(place)} className="group">
              <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-top-bar">Advanced Filters<ChevronDown className="size-4 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" /></summary>
              <div className="grid gap-3 sm:grid-cols-2">
                <AreaFilters noZone id="pg" district={district} area={area} field={field} label={label} />
              </div>
            </details>
          </form>
          {!guides.ok ? (
            <p role="status" className="mt-4 text-sm text-red-700">Guides could not be loaded. Please try again.</p>
          ) : guides.data.items.length > 0 ? (
            <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2">
              {guides.data.items.map((g) => <li key={g.slug}><PortalRow href={`/portal/guides/${g.slug}`} title={g.title} line={[zoneName(g.zoneSlug), g.summary].filter(Boolean).join(". ")} /></li>)}
            </ul>
          ) : query && <p role="status" className="mt-4 text-slate-700">{SEARCH.empty}</p>}
        </div>
      </section>

      <Section title={SUPPORT.title}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <li><PortalRow href="/portal/mentor" title={SUPPORT.mentorCta} /></li>
          <li><PortalRow href="/portal/welcome-pack" title={SUPPORT.packCta} /></li>
        </ul>
        <div className="mt-4">
          <ExtraCards apiBase={apiBase} />
        </div>
        <div className="mt-4">
          <WhatsAppButton apiBase={apiBase} topic="GENERAL" label="Message us on WhatsApp" regarding="the Student & Newcomer Portal" />
        </div>
      </Section>

      <Section title={UTILITIES.title} tint>
        <div className="grid items-start gap-3 md:grid-cols-2">
          <BinDay apiBase={apiBase} />
          <ul role="list" className="grid grid-cols-1 gap-2">
            {UTILITIES.cards.map((u) => <li key={u.href}><PortalRow href={u.href} title={u.title} line={u.line} newTab /></li>)}
          </ul>
        </div>
      </Section>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><PortalGateways /></div>

      {stats.length > 0 && (
        <Section title={JOURNEY.title}>
          <ul role="list" className="flex flex-wrap gap-x-6 gap-y-4">
            {stats.map((stat) => (
              <li key={stat.label}>
                <span className="block font-heading text-2xl font-bold text-teal-800">{stat.value}</span>
                <span className="text-sm text-slate-600">{stat.label}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-950">{GDPR_NOTICE}</p>
      </div>

      <Section title={FAQ.title}>
        <Faq items={FAQ.items.filter((item) => item.a !== "Answer to be added by the BayConnect team.")} />
      </Section>

      <Section title={ECOSYSTEM.title} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ECOSYSTEM.links.map((l) => <li key={l.href}><PortalRow href={l.href} title={l.label} /></li>)}
        </ul>
      </Section>
    </main>
  );
}
