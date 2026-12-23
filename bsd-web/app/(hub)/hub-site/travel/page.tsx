import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { apiGet, publicApiBase, type Page as ListPage, type PublicListItem } from "@/lib/api";
import { tile } from "@/components/care/ui";
import HeroScene from "@/components/hub/HeroScene";
import { A, Block, Faq, Ribbon, Swipe, btnGhostDark, btnLight, btnOutline } from "@/components/hub/ui";
import TransitHelper from "@/components/travel/TransitHelper";
import TravelSearch from "@/components/travel/TravelSearch";
import SettleHub from "@/components/travel/SettleHub";
import NvrTabs from "@/components/travel/NvrTabs";
import { SITES } from "@/lib/site";
import {
  ATTRACTIONS, COPY, DIRECTORY_FILTERS, FALLBACK_SETTINGS, FAQ, JOURNEYS, SERVICES, SOS_LINES, TRACKS, gbp, rideEnds, whenLabel,
  type RidePage, type Summary, type TransitRoute, type TravelSettings,
} from "@/lib/travel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Travel & Mobility Guide | BayConnect", description: COPY.sub };

export default async function Page() {
  const [settings, routes, rides, summary, ...places] = await Promise.all([
    apiGet<TravelSettings>("/travel/settings"),
    apiGet<{ items: TransitRoute[] }>("/travel/routes"),
    apiGet<RidePage>("/travel/rides"),
    apiGet<Summary>("/travel/summary"),
    ...DIRECTORY_FILTERS.map((d) => apiGet<ListPage<PublicListItem>>(`/businesses/search?q=${encodeURIComponent(d.q)}&pageSize=3`)),
  ]);
  const s = settings.ok ? settings.data : FALLBACK_SETTINGS;
  const list = routes.ok ? routes.data.items : [];
  const sum = summary.ok ? summary.data : null;
  const counts = sum ? [[sum.ridesPosted, "Shared Rides"], [sum.guideDownloads, "Guide Downloads"]].filter(([n]) => Number(n) > 0).map(([n, l]) => `${n} ${l}`) : [];
  const next = rides.ok ? rides.data.items.slice(0, 3) : [];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell text-white">
        <HeroScene mod="travel" />
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[26ch] font-heading text-3xl font-bold tracking-tight motion-safe:animate-rise sm:text-5xl">{COPY.h1}</h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <A href="#journeys" className={btnLight}>Explore Travel Guides</A>
            <A href="/travel/rides" className={btnGhostDark}>Find a Ride</A>
          </div>
          <ul role="list" className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {TRACKS.map((x) => (
              <li key={x.href} className="min-w-0">
                <A href={x.href} className="press block h-full rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 hover:bg-white/15">
                  <span className="block font-semibold">{x.title}</span>
                  <span className="block text-sm text-slate-300">{x.text}</span>
                </A>
              </li>
            ))}
          </ul>
          <div className="mt-6"><TravelSearch rides={sum?.byDestination} /></div>
          <Ribbon items={[...COPY.ribbon, ...counts]} />
        </div>
      </section>

      <Block id="journeys" title={COPY.journeyTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {JOURNEYS.filter((j) => j.href !== "/travel/rides").map((j) => (
            <li className="min-w-0" key={j.href}><TravelRow href={j.href} title={j.title} line={j.lines[0]} /></li>
          ))}
        </ul>
      </Block>

      <Block id="sos" title={COPY.sosTitle} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SOS_LINES.map((l) => <li key={l.tel}><TravelRow href={l.tel} title={l.label} /></li>)}
          <li><TravelRow href="/care/warm-hubs" title="Community Crisis Desk & Warm Hub Locator" /></li>
        </ul>
      </Block>

      <Block id="settle" title={COPY.settleTitle}>
        <A href="/travel/cheat-sheet" className={`${btnOutline} mb-4`}>Download Offline Cheat-Sheet</A>
        <SettleHub apiBase={publicApiBase()} destinations={s.destinations} />
      </Block>

      <Block id="rides" title={COPY.rideTitle}>
        <A href="/travel/rides/new" className={btnOutline}>Post a Ride</A>
        {next.length > 0 && (
          <ul role="list" className="mt-4 flex flex-wrap gap-2">
            {next.map((r) => (
              <li key={r.ref} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-navy-shell">
                {rideEnds(r).join(" → ")} · {whenLabel(r.departureAt)} · {r.seatsAvailable} / {r.totalSeats} seats · {gbp(r.askedPence)} per seat
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-slate-700">{COPY.noParcel} Ride sharing is cost sharing for fuel and tolls only.</p>
      </Block>

      <Block id="transit" title="Airport Transit & Express Bus Timetables" tint>
        <TransitHelper routes={list} />
      </Block>

      <Block id="bangladesh" title={COPY.bdTitle} tint>
        <NvrTabs verified={s.nvrVerified} feeNote={s.nvrFeeNote} />
        <p className="mt-3 text-sm text-slate-700">{COPY.oisc}</p>
      </Block>

      <Block id="wales" title={COPY.walesTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DIRECTORY_FILTERS.map((d, i) => {
            const r = places[i];
            const found = r?.ok ? r.data.items : [];
            return (
              <li key={d.href} className="min-w-0 space-y-2">
                <TravelRow href={d.href} title={d.label} />
                {found.map((b) => (
                  <A key={b.slug} href={`${SITES.bsd.origin}/businesses/${b.slug}`} className="press flex min-h-12 items-center justify-between gap-2 rounded-xl px-4 text-sm hover:bg-slate-100">
                    <span className="min-w-0 truncate font-semibold text-navy-shell">{b.name} <span className="font-normal text-slate-600">{b.postcodeDistrict}</span></span>
                    {b.offer && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">Privilege Pass {b.offer.percent ? `${b.offer.percent}% off` : "offer"}</span>}
                  </A>
                ))}
              </li>
            );
          })}
        </ul>
        <div className="mt-4"><Swipe cols="sm:grid-cols-3">{ATTRACTIONS.map((a) => <li key={a.href}><TravelRow href={a.href} title={a.name} /></li>)}</Swipe></div>
      </Block>

      <Block id="faq" title={COPY.faqTitle} tint><Faq items={FAQ} /></Block>

      <Block id="services" title={COPY.servicesTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.filter((c) => c.href !== "/portal/newcomers").map((c) => (
            <li className="min-w-0" key={c.href}><TravelRow href={c.href} title={c.title} line={c.text} /></li>
          ))}
        </ul>
      </Block>
    </main>
  );
}

function TravelRow({ href, title, line }: { href: string; title: string; line?: string }) {
  return (
    <A href={href} className={`${tile} hover:border-impact-teal`}>
      <span className="min-w-0">
        <span className="block break-words font-semibold text-navy-shell">{title}</span>
        {line && <span className="block truncate text-sm text-slate-600">{line}</span>}
      </span>
      <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
    </A>
  );
}
