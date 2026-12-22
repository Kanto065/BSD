import type { Metadata } from "next";
import { Check, ChevronRight } from "lucide-react";
import { apiGet, publicApiBase } from "@/lib/api";
import { tile } from "@/components/care/ui";
import HeroScene from "@/components/hub/HeroScene";
import { A, Block, Faq, btnGhostDark, btnLight, btnOutline } from "@/components/hub/ui";
import SettleHub from "@/components/travel/SettleHub";
import NvrTabs from "@/components/travel/NvrTabs";
import {
  ATTRACTIONS, COPY, DIRECTORY_FILTERS, FALLBACK_SETTINGS, FAQ, JOURNEYS, SERVICES, SOS_LINES, duration, gbp, whenLabel,
  type RidePage, type TransitRoute, type TravelSettings,
} from "@/lib/travel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Travel & Mobility Guide | BayConnect", description: COPY.sub };

export default async function Page() {
  const [settings, routes, rides] = await Promise.all([
    apiGet<TravelSettings>("/travel/settings"),
    apiGet<{ items: TransitRoute[] }>("/travel/routes"),
    apiGet<RidePage>("/travel/rides"),
  ]);
  const s = settings.ok ? settings.data : FALLBACK_SETTINGS;
  const list = routes.ok ? routes.data.items : [];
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
                {r.originZone} → {r.destinationName} · {whenLabel(r.departureAt)} · {r.seatsAvailable} / {r.totalSeats} seats · {gbp(r.askedPence)} per seat
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-slate-700">{COPY.noParcel} Ride sharing is cost sharing for fuel and tolls only.</p>
      </Block>

      <Block id="transit" title="Airport Transit & Express Bus Timetables" tint>
        {list.length === 0 ? <p className="text-slate-700">No timetables are listed right now.</p> : (
          <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {list.map((r) => {
              const title = `${r.operator} ${r.service}`;
              const line = `${r.origin} → ${r.destination} · ${r.departures} · ${duration(r.durationMin)}${r.farePence == null ? "" : ` · ${gbp(r.farePence)}`}`;
              return (
                <li key={r.id} className="min-w-0">
                  {r.bookUrl ? <TravelRow href={r.bookUrl} title={title} line={line} /> : (
                    <div className="flex items-start gap-2 px-4 py-3">
                      <Check className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
                      <span>
                        <span className="block font-semibold text-navy-shell">{title}</span>
                        <span className="block text-sm text-slate-600">{line}</span>
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Block>

      <Block id="bangladesh" title={COPY.bdTitle} tint>
        <NvrTabs verified={s.nvrVerified} feeNote={s.nvrFeeNote} />
        <p className="mt-3 text-sm text-slate-700">{COPY.oisc}</p>
      </Block>

      <Block id="wales" title={COPY.walesTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DIRECTORY_FILTERS.map((d) => <li key={d.href}><TravelRow href={d.href} title={d.label} /></li>)}
          {ATTRACTIONS.map((a) => <li key={a.href}><TravelRow href={a.href} title={a.name} /></li>)}
        </ul>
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
