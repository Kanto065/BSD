import type { Metadata } from "next";
import { apiGet, publicApiBase } from "@/lib/api";
import { A, Block, Faq, Hero, Ribbon, Swipe, btnLight, btnGhostDark, btnOutline, card } from "@/components/hub/ui";
import TravelSearch from "@/components/travel/TravelSearch";
import SettleHub from "@/components/travel/SettleHub";
import NvrTabs from "@/components/travel/NvrTabs";
import {
  ATTRACTIONS, COPY, DIRECTORY_FILTERS, FALLBACK_SETTINGS, FAQ, JOURNEYS, SERVICES, SOS_LINES, duration, gbp, whenLabel,
  type Ride, type RidePage, type Summary, type TransitRoute, type TravelSettings,
} from "@/lib/travel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Travel & Mobility Guide | BayConnect", description: COPY.sub };

export default async function Page() {
  const [settings, summary, routes, rides] = await Promise.all([
    apiGet<TravelSettings>("/travel/settings"),
    apiGet<Summary>("/travel/summary"),
    apiGet<{ items: TransitRoute[] }>("/travel/routes"),
    apiGet<RidePage>("/travel/rides"),
  ]);
  const s = settings.ok ? settings.data : FALLBACK_SETTINGS;
  const apiBase = publicApiBase();
  const list: TransitRoute[] = routes.ok ? routes.data.items : [];
  const next: Ride[] = rides.ok ? rides.data.items.slice(0, 3) : [];

  return (
    <main>
      <Hero pill={COPY.pill} h1={COPY.h1} sub={COPY.sub}>
        <p className="mt-3 font-semibold text-teal-200">{COPY.tagline}</p>
        <p className="mt-2 max-w-[62ch] text-sm text-slate-200">{COPY.ecosystem}</p>
        <p aria-label="Your journey" className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold">
          {COPY.journeyPills.map((p, i) => (
            <span key={p} className="flex items-center gap-2"><span className="rounded-full bg-white/10 px-3 py-1.5">{p}</span>{i < COPY.journeyPills.length - 1 && <span aria-hidden="true">➔</span>}</span>
          ))}
        </p>
        <div className="mt-6"><TravelSearch /></div>
        <div className="mt-6 flex flex-wrap gap-3">
          <A href="#journeys" className={btnLight}>Explore Travel & Settlement Guides</A>
          <A href="/travel/rides" className={btnGhostDark}>Find/Post Fuel-Cap Ride</A>
          <A href="/travel/cheat-sheet" className={btnGhostDark}>Download Offline PDF Cheat-Sheet</A>
        </div>
        <Ribbon items={COPY.ribbon} />
        {summary.ok && (
          <p className="mt-3 text-sm text-slate-200" aria-label="Live counts">
            🚗 {summary.data.activeRides} Active Shared Rides | 📥 {summary.data.guideDownloads} Guide Downloads | 📍 SA1–SA34 Regional Coverage
          </p>
        )}
      </Hero>

      <Block id="journeys" title={COPY.journeyTitle} sub={COPY.journeyTag}>
        <Swipe>
          {JOURNEYS.map((j) => (
            <li key={j.title} className="w-72 shrink-0 snap-start sm:w-auto">
              <div className={`${card} flex h-full flex-col`}>
                <h3 className="font-heading text-lg font-bold text-navy-shell">{j.icon} {j.title}</h3>
                <ul role="list" className="mt-2 flex-1 space-y-1 text-slate-700">{j.lines.map((l) => <li key={l}>• {l}</li>)}</ul>
                <A href={j.href} className={`${btnOutline} mt-4 text-sm`}>{j.cta} ➔</A>
              </div>
            </li>
          ))}
        </Swipe>
      </Block>

      <Block id="sos" title={`🚨 ${COPY.sosTitle}`} sub="Instant access to emergency hotlines and community support when you need it most." tint>
        <ul role="list" className="grid gap-2 sm:grid-cols-2">
          {SOS_LINES.map((l) => <li key={l.label}><a href={l.tel} className="press flex min-h-12 items-center rounded-xl border border-slate-300 px-4 font-semibold text-top-bar">{l.label}</a></li>)}
          <li><A href="/care/warm-hubs" className="press flex min-h-12 items-center rounded-xl border border-slate-300 px-4 font-semibold text-top-bar">🤝 Community Crisis Desk & Warm Hub Locator</A></li>
        </ul>
      </Block>

      <Block id="settle" title={`🛫 ${COPY.settleTitle}`} sub={COPY.settleTag}>
        <A href="/travel/cheat-sheet" className={`${btnOutline} mb-4`}>📄 Download Offline PDF &quot;Welcome Swansea Cheat-Sheet&quot;</A>
        <SettleHub apiBase={apiBase} destinations={s.destinations} />
      </Block>

      <Block id="transit" title="✈️ Airport Transit & Express Bus Timetables" sub="Coach and rail options from South Wales, kept by BayConnect admins. Times are guides: check the operator before you travel." tint>
        {list.length === 0 ? <p className="text-slate-700">No timetables are listed right now.</p> : (
          <ul role="list" className="space-y-3">
            {list.map((r) => (
              <li key={r.id} className={card}>
                <h3 className="font-heading text-lg font-bold text-navy-shell">{r.mode === "COACH" ? "🚌" : "🚆"} {r.operator} {r.service}</h3>
                <p className="mt-1 text-slate-800">{r.origin} ➔ {r.destination}</p>
                <p className="mt-1 text-slate-800">Next Departures: {r.departures} | Duration: {duration(r.durationMin)}</p>
                {r.farePence != null && <p className="mt-1 text-slate-800">Fare Indicator: full fare from {gbp(r.farePence)}{r.mode === "COACH" ? " (a Young Person Coachcard takes a third off)" : ""}</p>}
                {r.note && <p className="mt-1 text-sm text-slate-700">{r.note}</p>}
                {r.bookUrl && <A href={r.bookUrl} className={`${btnOutline} mt-3 text-sm`}>Book / Check Schedule</A>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-slate-700">Luggage limit on coaches: 1 large suitcase + 1 handbag. {/* CLIENT-REVIEW: the document also says max 2 x 23kg for the helper. */}</p>
      </Block>

      <Block id="rides" title={`🚗 ${COPY.rideTitle}`} sub={COPY.rideTag}>
        {next.length === 0 ? <p className="text-slate-700">No rides are listed yet. Be the first to share one.</p> : (
          <ul role="list" className="grid gap-3 sm:grid-cols-3">
            {next.map((r) => (
              <li key={r.ref} className={card}>
                <p className="font-semibold text-navy-shell">{r.originZone} ➔ {r.destinationName}</p>
                <p className="text-slate-800">{whenLabel(r.departureAt)}</p>
                <p className="text-slate-800">{r.seatsAvailable} / {r.totalSeats} seats | {gbp(r.askedPence)} per seat</p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <A href="/travel/rides" className={`${btnOutline}`}>See all rides</A>
          <A href="/travel/rides/new" className={`${btnOutline}`}>Post a ride</A>
        </div>
        <p className="mt-3 text-sm text-slate-700">{COPY.noParcel} Ride sharing is cost sharing for fuel and tolls only.</p>
      </Block>

      <Block id="bangladesh" title={`🇧🇩 ${COPY.bdTitle}`} sub={COPY.bdTag} tint>
        <NvrTabs verified={s.nvrVerified} feeNote={s.nvrFeeNote} />
        <p className="mt-3 text-sm text-slate-700">⚠️ {COPY.oisc}</p>
      </Block>

      <Block id="wales" title={`🏖 ${COPY.walesTitle}`} sub={COPY.walesTag}>
        <ul role="list" className="flex flex-wrap gap-2">
          {DIRECTORY_FILTERS.map((d) => <li key={d.label}><A href={d.href} className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-5 font-semibold text-white">{d.label}</A></li>)}
        </ul>
        <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-3">
          {ATTRACTIONS.map((a) => <li key={a.name}><A href={a.href} className="press flex min-h-12 items-center rounded-xl border border-slate-300 bg-white px-4 font-semibold text-navy-shell">{a.name}</A></li>)}
        </ul>
        <p className="mt-3 text-slate-800">Privilege Pass Local Perks: instant discounts at listed partner merchants. <A href="https://card.bsd.wales" className="font-semibold text-top-bar underline">See the Pass</A></p>
      </Block>

      <Block id="faq" title={`➕ ${COPY.faqTitle}`} tint><Faq items={FAQ} /></Block>

      <Block id="services" title={`🌐 ${COPY.servicesTitle}`} sub={COPY.servicesTag}>
        <Swipe>
          {SERVICES.map((c) => (
            <li key={c.title} className="w-64 shrink-0 snap-start sm:w-auto">
              <div className={`${card} flex h-full flex-col`}>
                <h3 className="font-heading text-base font-bold text-navy-shell">{c.icon} {c.title}</h3>
                <p className="mt-1 flex-1 text-sm text-slate-700">{c.text}</p>
                <A href={c.href} className={`${btnOutline} mt-3 text-sm`}>{c.cta}</A>
              </div>
            </li>
          ))}
        </Swipe>
      </Block>
    </main>
  );
}
