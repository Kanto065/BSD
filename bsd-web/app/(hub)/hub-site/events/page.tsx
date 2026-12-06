import HeroScene from "@/components/hub/HeroScene";
import Link from "next/link";
import type { Metadata } from "next";
import { apiGet, publicApiBase } from "@/lib/api";
import { MODULES } from "@/lib/hub";
import {
  CATEGORIES, COPY, FAQ, MILESTONES, PARTNER_CATEGORIES, TICKET_HINT, TICKET_LABEL, TOOLKIT, apiQuery, filterQuery, partnerHref, readFilters,
  type EventItem, type EventPage, type TicketKind,
} from "@/lib/events";
import EventCard from "@/components/events/EventCard";
import FeaturedCarousel from "@/components/events/FeaturedCarousel";
import FilterBar from "@/components/events/FilterBar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events & Culture | BayConnect", description: COPY.sub };

const h2 = "font-heading text-2xl font-bold tracking-tight text-navy-shell";
const cta = "press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = readFilters(await searchParams);
  const apiBase = publicApiBase();
  const [feed, featured] = await Promise.all([apiGet<EventPage>(`/events${apiQuery(f)}`), apiGet<{ items: EventItem[] }>("/events/featured")]);
  const items = feed.ok ? feed.data.items : [];
  const totalPages = feed.ok ? Math.max(1, Math.ceil(feed.data.total / feed.data.pageSize)) : 1;
  const page = f.page ?? 1;

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="events" />
        <div className="mx-auto max-w-5xl">
          <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-teal-200">{COPY.pill}</p>
          <h1 className="mt-4 max-w-[24ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{COPY.h1}</h1>
          <p className="mt-3 max-w-[60ch] text-lg text-slate-200">{COPY.sub}</p>
          <p className="mt-3 max-w-[60ch] text-sm text-teal-200">{COPY.ecosystem}</p>
          <ul role="list" className="mt-4 flex flex-wrap gap-2 text-sm">
            {COPY.ribbon.map((r) => <li key={r} className="rounded-full bg-white/10 px-3 py-1.5">{r}</li>)}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#feed" className={`${cta} bg-white text-navy-shell`}>Browse Events</a>
            <Link href="/events/new" className={`${cta} bg-amber-gold text-white`}>Host An Event Free</Link>
            <Link href="/me/tickets" className={`${cta} text-white ring-1 ring-white/40`}>My Tickets Dashboard</Link>
          </div>
          <p className="mt-4 text-sm text-slate-200">{COPY.memberShortcut} <Link href="/events/manage" className="font-semibold text-white underline">Open My Events Dashboard</Link></p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-labelledby="cats">
          <h2 id="cats" className={h2}>{COPY.categoriesTitle}</h2>
          <ul role="list" className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            {CATEGORIES.map((c) => (
              <li key={c.value} className="w-56 shrink-0 snap-start">
                <Link href={`/events${filterQuery({ ...f, category: f.category === c.value ? undefined : c.value, page: 1 })}#feed`} aria-pressed={f.category === c.value}
                  className={`card-lift flex h-full min-h-12 flex-col rounded-xl border p-4 ${f.category === c.value ? "border-top-bar bg-sky-50" : "border-slate-200 bg-white"}`}>
                  <span className="font-semibold text-navy-shell">{c.label}</span>
                  <span className="mt-1 text-sm text-slate-600">({c.hint})</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <FilterBar f={f} />

        {featured.ok && featured.data.items.length > 0 && (
          <section aria-labelledby="featured">
            <h2 id="featured" className={h2}>{COPY.featuredTitle}</h2>
            <div className="mt-4"><FeaturedCarousel items={featured.data.items} apiBase={apiBase} /></div>
          </section>
        )}

        <section id="feed" aria-labelledby="feedh" className="scroll-mt-24">
          <h2 id="feedh" className={h2}>{COPY.feedTitle}</h2>
          {!feed.ok ? (
            <p className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900">Events could not be loaded right now. Please try again in a moment.</p>
          ) : items.length === 0 ? (
            <p className="mt-4 rounded-xl border border-slate-200 bg-white p-6 text-slate-700">No events match yet. Try fewer filters, or <Link href="/events/new" className="font-semibold text-top-bar underline">host one for free</Link>.</p>
          ) : (
            <ul role="list" className={`mt-4 grid gap-4 ${f.view === "list" ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
              {items.map((e) => <li key={e.ref}><EventCard e={e} list={f.view === "list"} /></li>)}
            </ul>
          )}
          {totalPages > 1 && (
            <nav aria-label="Pages" className="mt-6 flex items-center justify-between">
              {page > 1 ? <Link href={`/events${filterQuery({ ...f, page: page - 1 })}#feed`} className={`${cta} ring-1 ring-slate-300`}>Previous</Link> : <span />}
              <span className="text-sm text-slate-700">Page {page} of {totalPages}</span>
              {page < totalPages ? <Link href={`/events${filterQuery({ ...f, page: page + 1 })}#feed`} className={`${cta} ring-1 ring-slate-300`}>Next</Link> : <span />}
            </nav>
          )}
        </section>

        <section aria-labelledby="tix">
          <h2 id="tix" className={h2}>{COPY.ticketingTitle}</h2>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(TICKET_LABEL) as TicketKind[]).map((k) => (
              <li key={k} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="font-semibold text-navy-shell">{TICKET_LABEL[k]}</p>
                <p className="mt-1 text-sm text-slate-600">({TICKET_HINT[k]})</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-700">30-Sec Dynamic QR (In-App) | 1-Page Offline PDF Cheat-Sheet</p>
          <p className="mt-2 text-sm text-slate-700">{COPY.payNote}</p>
        </section>

        <section aria-labelledby="cal">
          <h2 id="cal" className={h2}>{COPY.calendarTitle}</h2>
          <p className="mt-1 text-slate-700">{COPY.calendarTag}</p>
          <ul role="list" className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            {MILESTONES.map((m) => (
              <li key={m.name} className="w-60 shrink-0 snap-start">
                <Link href={`/events?category=${m.category}#feed`} className="card-lift flex h-full min-h-12 flex-col rounded-xl bg-teal-50 p-4 ring-1 ring-teal-100">
                  <span className="font-semibold text-teal-950">{m.name}</span>
                  <span className="mt-1 text-sm text-teal-900">{m.line}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tool">
          <h2 id="tool" className={h2}>{COPY.toolkitTitle}</h2>
          <p className="mt-1 text-slate-700">{COPY.toolkitTag}</p>
          <p className="mt-1 text-sm text-slate-700">{COPY.hostFree}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-3">
            {TOOLKIT.map((t) => (
              <li key={t.name}>
                {/^https?:/.test(t.href) ? (
                  <a href={t.href} className="card-lift flex min-h-12 flex-col rounded-xl border border-slate-200 bg-white p-4"><span className="font-semibold text-navy-shell">{t.name}</span><span className="mt-1 text-sm text-slate-600">({t.line})</span></a>
                ) : (
                  <Link href={t.href} className="card-lift flex min-h-12 flex-col rounded-xl border border-slate-200 bg-white p-4"><span className="font-semibold text-navy-shell">{t.name}</span><span className="mt-1 text-sm text-slate-600">({t.line})</span></Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="partners">
          <h2 id="partners" className={h2}>{COPY.partnersTitle}</h2>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PARTNER_CATEGORIES.map((p) => (
              <li key={p.name}><a href={partnerHref(p.slug)} className="card-lift flex min-h-12 items-center rounded-xl border border-slate-200 bg-white p-4 font-semibold text-navy-shell">{p.name}</a></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="grid">
          <h2 id="grid" className={h2}>{COPY.gridTitle}</h2>
          <p className="mt-1 text-slate-700">{COPY.gridLine}</p>
          <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => {
              const here = m.href === "/events";
              const cls = `flex min-h-12 items-center rounded-xl border px-4 text-sm font-semibold ${here ? "border-top-bar bg-sky-50 text-top-bar" : "border-slate-200 bg-white text-navy-shell"}`;
              return (
                <li key={m.code}>
                  {m.external ? <a href={m.href} className={cls}>{m.name}</a> : <Link href={m.href} className={cls} aria-current={here ? "page" : undefined}>{m.name}{here ? " [ACTIVE]" : ""}</Link>}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className={h2}>{COPY.faqTitle}</h2>
          <div className="mt-4 space-y-2">
            {FAQ.map((x) => (
              <details key={x.q} className="group rounded-xl border border-slate-200 bg-white">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold text-navy-shell">{x.q}<span aria-hidden="true" className="text-xl group-open:rotate-45">+</span></summary>
                <p className="px-4 pb-4 text-slate-700">{x.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
