import HeroScene from "@/components/hub/HeroScene";
import Link from "next/link";
import { Check, ChevronRight, Shield } from "lucide-react";
import { Faq } from "@/components/hub/ui";
import { apiGet } from "@/lib/api";
import { COST_STRIP, FAQ, HERO, LISTENING_HREF, NETWORK, PARTNERS, PRIVACY_RIBBON, SERVICES, WELLBEING, type Counters, type WarmHub } from "@/lib/care";
import { SOS } from "@/lib/hub";
import CareSearch from "@/components/care/CareSearch";
import { Section, card, outlineBtn, primaryBtn, tile } from "@/components/care/ui";
import { GratitudeWall } from "@/components/care/CareExtras";
import HadiyaTabs from "@/components/care/HadiyaTabs";
import { GRATITUDE, type GratitudeItem, type PackView } from "@/lib/care-extras";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic"; // the request form needs the API address of the running deployment
export const metadata = { title: "Community Care & Support Hub | BayConnect" };

// Static copy of the SOS hubs, used only if the API cannot be reached.
const FALLBACK_HUBS: WarmHub[] = SOS.hubs.map((h) => ({ name: h.name, location: h.where, district: /\((SA\d+)\)/.exec(h.where)?.[1] ?? "", services: h.services }));

export default async function CareHome() {
  const [hubsRes, countRes, noteRes, packsRes] = await Promise.all([apiGet<{ hubs: WarmHub[] }>("/care/warm-hubs", { revalidate: 60 }), apiGet<Counters>("/care/counters", { revalidate: 60 }), apiGet<{ items: GratitudeItem[] }>("/care/gratitude", { revalidate: 60 }), apiGet<{ items: PackView[] }>("/care/packs", { revalidate: 60 })]);
  const hubs = hubsRes.ok && hubsRes.data.hubs.length > 0 ? hubsRes.data.hubs : FALLBACK_HUBS;
  const counters = countRes.ok ? countRes.data : null;
  const stats = counters
    ? [
        { n: counters.packsShared, l: "Care Packs Shared" },
        { n: counters.householdsSupported ?? counters.packsShared, l: "Families & Students Supported" },
        { n: counters.studentKits, l: "Student Exam Care Kits" },
        { n: counters.volunteers, l: "Active Discreet Volunteers" },
      ]
    : [];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell text-white">
        <HeroScene mod="care" />
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[22ch] font-heading text-3xl font-bold tracking-tight motion-safe:animate-rise sm:text-5xl">{HERO.h1}</h1>
          <p className="mt-4 flex max-w-[52ch] items-start gap-2 text-slate-200">
            <Shield className="mt-1 size-4 shrink-0 text-teal-200" aria-hidden="true" />
            {HERO.trust}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/care/request" className={primaryBtn}>Request Confidential Support</Link>
            <Link href="/care/sponsor" className="press inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-base font-semibold text-navy-shell hover:bg-slate-100">Sponsor or Share a Hadiya</Link>
            <Link href="/care/request?contact=WHATSAPP_VOICE" className="press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold text-white ring-1 ring-white/50">Send Voice Note Request via WhatsApp</Link>
          </div>
          <p className="mt-4 text-sm text-slate-300">{COST_STRIP.join(" · ")}</p>
          <Link href="/care/status" className="mt-1 inline-flex min-h-12 items-center text-sm font-semibold text-white underline underline-offset-2">Check Hadiya Status</Link>
        </div>
      </section>

      <Section title="Community Care Services">
        <div className="mb-4"><CareSearch hubs={hubs} /></div>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.title}>
              <Link href={s.href} className={`${tile} hover:border-impact-teal`}>
                <span className="min-w-0">
                  <span className="block font-semibold text-navy-shell">{s.title}</span>
                  <span className="block truncate text-sm text-slate-600">{s.line}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <div id="hadiya" className="scroll-mt-24">
        <Section title="Request Support or Sponsor a Hadiya" sub="Choose whether you need a confidential care package or wish to sponsor a gift for a neighbour across South Wales." tint>
          <HadiyaTabs apiBase={publicApiBase()} packs={packsRes.ok ? packsRes.data.items : []} counters={counters} />
        </Section>
      </div>

      <Section title={WELLBEING.title}>
        <ul role="list" className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {WELLBEING.cards.map((c, i) => (
            <li key={c.title} className={`${card} flex flex-col`}>
              <h3 className="font-semibold text-navy-shell">{c.title}</h3>
              <p className="mt-1 flex-1 text-sm text-slate-600">{c.line}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {i === 0 && <Link href={LISTENING_HREF} className={primaryBtn}>Request Listening Chat</Link>}
                {i === 1 && WELLBEING.calls.map((x) => <a key={x.tel} href={x.tel} className="press inline-flex min-h-12 items-center rounded-full bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800">{x.label}</a>)}
                {i === 2 && <Link href="/care/warm-hubs" className={outlineBtn}>Find Nearest Drop-In</Link>}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {stats.some((s) => s.n > 0) && (
        <Section title="Our Shared Community Impact">
          <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <li key={s.l}>
                <span className="block font-heading text-3xl font-bold text-teal-800">{s.n.toLocaleString("en-GB")}</span>
                <span className="text-sm text-slate-600">{s.l}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={GRATITUDE.title}>
        <GratitudeWall items={noteRes.ok ? noteRes.data.items : []} apiBase={publicApiBase()} />
      </Section>

      <Section title={PRIVACY_RIBBON.title} tint>
        <ul role="list" className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {PRIVACY_RIBBON.points.map((p) => (
            <li key={p.title} className="flex items-center gap-2 font-semibold text-navy-shell">
              <Check className="size-5 shrink-0 text-teal-700" aria-hidden="true" />{p.title}
            </li>
          ))}
        </ul>
        <Link href="/care/privacy" className="mt-4 inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2">{PRIVACY_RIBBON.link}</Link>
      </Section>

      <Section title="Frequently Asked Questions">
        <Faq items={FAQ} />
      </Section>

      <Section title={NETWORK.title} tint>
        <ul role="list" className="flex flex-wrap gap-2">
          {NETWORK.items.map((n) => (
            <li key={n.title}><a href={n.href} className="press inline-flex min-h-11 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell hover:border-impact-teal">{n.title}</a></li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-slate-500">{PARTNERS.items.join(" · ")}</p>
      </Section>
    </main>
  );
}
