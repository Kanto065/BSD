
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import HeroScene from "@/components/hub/HeroScene";
import { btnGhostDark, btnLight, btnOutline, Faq } from "@/components/hub/ui";
import { Section, tile } from "@/components/care/ui";
import EventCard from "@/components/events/EventCard";
import HeritageTabs from "@/components/events/HeritageTabs";
import VolunteerButtons from "@/components/events/VolunteerButtons";
import PinsMap from "@/components/search/PinsMap";
import FilterBar from "@/components/events/FilterBar";
import { apiGet } from "@/lib/api";
import { districtLabel } from "@/lib/areas";
import { MODULES } from "@/lib/hub";
import { pointFromPostcode, type Pin } from "@/lib/near-api";
import type { Story } from "@/lib/voice-api";
import {
  CATEGORIES, COPY, FAQ, HERITAGE, PARTNER_CATEGORIES, TICKET_LABEL, TOOLKIT, VOLUNTEER, apiQuery, filterQuery, partnerHref, readFilters,
  type EventItem, type EventPage, type HeritageItem,
} from "@/lib/events";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events & Culture | BayConnect", description: COPY.sub };

const partnerLinks = new Map<string, string>();
for (const partner of PARTNER_CATEGORIES) {
  const href = partnerHref(partner.slug);
  const label = partnerLinks.get(href);
  partnerLinks.set(href, label ? `${label} / ${partner.name}` : partner.name);
}

function EventRow({ href, title, line, active }: { href: string; title: string; line?: string; active?: boolean }) {
  const children = (
    <>
      <span className="min-w-0 font-semibold text-navy-shell">
        {title}
        {line && <span className="block truncate text-sm font-normal text-slate-600">{line}</span>}
      </span>
      <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
    </>
  );
  const className = `${tile} ${active ? "border-top-bar bg-sky-50" : "hover:border-top-bar"}`;
  return /^https?:/.test(href)
    ? <a href={href} className={className}>{children}</a>
    : <Link href={href} aria-current={active ? "true" : undefined} className={className}>{children}</Link>;
}

function EventCards({ items, list = false }: { items: EventItem[]; list?: boolean }) {
  return (
    <ul role="list" className={`grid gap-4 ${list ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
      {items.map((e) => <li key={e.ref}><EventCard e={e} list={list} /></li>)}
    </ul>
  );
}

/** One pin per postcode sector, in the middle of the sector. A pin opens the events of that sector. */
function venuePins(items: EventItem[]): Pin[] {
  const by = new Map<string, EventItem[]>();
  for (const e of items) by.set(e.postcodeDistrict, [...(by.get(e.postcodeDistrict) ?? []), e]);
  return [...by].flatMap(([d, all]) => {
    const p = pointFromPostcode(d);
    return p ? [{ geometry: { coordinates: [p.lng, p.lat] as [number, number] }, properties: { id: d, slug: d, name: all.length === 1 ? all[0]!.title : `${all.length} events`, categoryName: districtLabel(d), verificationStatus: "NEWLY_LISTED" } }] : [];
  });
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = readFilters(await searchParams);
  const [feed, featured, heritage, voices] = await Promise.all([
    apiGet<EventPage>(`/events${apiQuery(f)}`),
    apiGet<{ items: EventItem[] }>("/events/featured"),
    apiGet<{ items: HeritageItem[] }>("/events/heritage"),
    apiGet<{ items: Story[] }>("/events/voices"),
  ]);
  const items = feed.ok ? feed.data.items : [];
  const feedRefs = new Set(items.map((e) => e.ref));
  const spotlight = featured.ok ? featured.data.items.filter((e) => !feedRefs.has(e.ref)) : [];
  const totalPages = feed.ok ? Math.max(1, Math.ceil(feed.data.total / feed.data.pageSize)) : 1;
  const page = f.page ?? 1;
  const hostHref = "/events/new";
  const organiserTools = TOOLKIT.filter((t) => t.href !== hostHref);
  const organiserHrefs = new Set<string>(organiserTools.map((t) => t.href));

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="events" />
        <div className="mx-auto max-w-5xl">
          <h1 className="max-w-[24ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{COPY.h1}</h1>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href="#feed" className={btnLight}>Browse Events</a>
            <Link href={hostHref} className={btnGhostDark}>Host an Event</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
        <section id="feed" aria-labelledby="feedh" className="scroll-mt-24">
          <h2 id="feedh" className="font-heading text-2xl font-bold text-navy-shell">{COPY.feedTitle}</h2>
          <div id="cal" className="mt-4 scroll-mt-24"><FilterBar f={f} /></div>
          {!feed.ok ? (
            <p role="status" className="mt-4 text-slate-700">Events could not be loaded right now. Please try again in a moment.</p>
          ) : items.length === 0 ? (
            <p role="status" className="mt-4 text-slate-700">No events match yet. Try fewer filters.</p>
          ) : (
            <div className="mt-4">
              {f.view === "map" ? (
                <>
                  <PinsMap pins={venuePins(items)} label="Map of events by postcode sector" linkBase="/events?near=" />
                  <p className="mt-2 text-sm text-slate-700">Each pin is the middle of a postcode sector. The full address is on the event page.</p>
                </>
              ) : <EventCards items={items} list={f.view === "list"} />}
            </div>
          )}
          {totalPages > 1 && (
            <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-2">
              {page > 1 ? <Link href={`/events${filterQuery({ ...f, page: page - 1 })}#feed`} className={btnOutline}>Previous</Link> : <span />}
              <span className="text-sm text-slate-700">Page {page} of {totalPages}</span>
              {page < totalPages ? <Link href={`/events${filterQuery({ ...f, page: page + 1 })}#feed`} className={btnOutline}>Next</Link> : <span />}
            </nav>
          )}
        </section>
      </div>

      <span id="cats" className="block scroll-mt-24" />
      <Section title={COPY.categoriesTitle} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => (
            <li key={c.value}>
              <EventRow href={`/events${filterQuery({ ...f, category: f.category === c.value ? undefined : c.value, page: 1 })}#feed`}
                title={c.label} line={c.hint} active={f.category === c.value} />
            </li>
          ))}
        </ul>
      </Section>

      {spotlight.length > 0 && <Section title={COPY.featuredTitle}><EventCards items={spotlight} /></Section>}

      <Section title={COPY.toolkitTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {organiserTools.map((t) => <li key={t.href}><EventRow href={t.href} title={t.name} line={t.line} /></li>)}
        </ul>
      </Section>

      <Section title={COPY.ticketingTitle} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(TICKET_LABEL).map((label) => (
            <li key={label} className="flex items-center gap-2 font-semibold text-navy-shell">
              <Check className="size-5 shrink-0 text-teal-700" aria-hidden="true" />{label}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-700">{COPY.payNote}</p>
        <Link href="/me/tickets" className={`${btnOutline} mt-4`}>My Tickets Dashboard</Link>
      </Section>

      <Section title={VOLUNTEER.title} sub={VOLUNTEER.tagline}>
        <VolunteerButtons />
      </Section>

      <Section title={HERITAGE.title} sub={HERITAGE.tagline} tint>
        <HeritageTabs today={heritage.ok ? heritage.data.items.slice(0, 2) : []} voices={voices.ok ? voices.data.items.slice(0, 2) : []} />
        <Link href="/events/heritage" className={`${btnOutline} mt-4`}>{HERITAGE.cta}</Link>
      </Section>

      <Section title={COPY.faqTitle}>
        <Faq items={FAQ} />
      </Section>

      <Section title={COPY.partnersTitle} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[...partnerLinks].map(([href, title]) => <li key={href}><EventRow href={href} title={title} /></li>)}
        </ul>
      </Section>

      <Section title={COPY.gridTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.filter((m) => m.href !== "/events" && !organiserHrefs.has(m.href)).map((m) => (
            <li key={m.code}><EventRow href={m.href} title={m.name} /></li>
          ))}
        </ul>
      </Section>
    </main>
  );
}
