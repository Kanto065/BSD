import HeroScene from "@/components/hub/HeroScene";
import Link from "next/link";
import { Shield } from "lucide-react";
import { apiGet } from "@/lib/api";
import { COST_STRIP, FAQ, HERO, JOURNEYS, NETWORK, PARTNERS, PRIVACY_RIBBON, SERVICES, WELLBEING, type Counters, type WarmHub } from "@/lib/care";
import { SOS } from "@/lib/hub";
import CareSearch from "@/components/care/CareSearch";
import { Section, card, outlineBtn, primaryBtn } from "@/components/care/ui";
import { GratitudeWall } from "@/components/care/CareExtras";
import { GRATITUDE, type GratitudeItem } from "@/lib/care-extras";
import { publicApiBase } from "@/lib/api";

export const revalidate = 60;
export const metadata = { title: "Community Care & Support Hub | BayConnect" };

// Static copy of the SOS hubs, used only if the API cannot be reached.
const FALLBACK_HUBS: WarmHub[] = SOS.hubs.map((h) => ({ name: h.name, location: h.where, district: /\((SA\d+)\)/.exec(h.where)?.[1] ?? "", services: h.services }));

export default async function CareHome() {
  const [hubsRes, countRes, noteRes] = await Promise.all([apiGet<{ hubs: WarmHub[] }>("/care/warm-hubs", { revalidate: 60 }), apiGet<Counters>("/care/counters", { revalidate: 60 }), apiGet<{ items: GratitudeItem[] }>("/care/gratitude", { revalidate: 60 })]);
  const hubs = hubsRes.ok && hubsRes.data.hubs.length > 0 ? hubsRes.data.hubs : FALLBACK_HUBS;
  const counters = countRes.ok ? countRes.data : null;
  const stats = counters
    ? [
        { n: counters.packsShared, l: "Care Packs Shared" },
        { n: counters.studentKits, l: "Student Exam Care Kits" },
        { n: counters.volunteers, l: "Active Discreet Volunteers" },
      ]
    : [];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell text-white">
        <HeroScene mod="care" />
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">{HERO.badge}</p>
          <p className="mt-3 text-sm font-semibold text-teal-200">{HERO.tagline}</p>
          <h1 className="mt-2 max-w-[24ch] font-heading text-3xl font-bold tracking-tight sm:text-4xl">{HERO.h1}</h1>
          <p className="mt-3 max-w-[60ch] text-lg text-slate-200">{HERO.sub}</p>
          <p className="mt-2 max-w-[60ch] text-sm text-slate-300">{HERO.ecosystem}</p>
          <p className="mt-3 flex max-w-[60ch] items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm">
            <Shield className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {HERO.trust}
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href="/care/request" className={primaryBtn}>Request Confidential Support</Link>
            <Link href="/care/sponsor" className="press inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-base font-semibold text-navy-shell hover:bg-slate-100">Sponsor or Share a Hadiya</Link>
            <Link href="/care/wellbeing" className="press inline-flex min-h-12 items-center justify-center rounded-full border-2 border-white px-6 text-base font-semibold text-white hover:bg-white/10">Mental Wellbeing &amp; Emergency SOS</Link>
          </div>
          <Link href="/care/status" className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold underline underline-offset-2">Check Hadiya Status</Link>
          <div className="mt-4 text-slate-900"><CareSearch hubs={hubs} /></div>
          <ul role="list" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-200">
            {COST_STRIP.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      </section>

      <Section title="How Can We Support You Today?" sub="Select a pathway below to access confidential care, gifts, or guidance tailored to your situation.">
        <ul role="list" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {JOURNEYS.map((j) => (
            <li key={j.title} className="w-64 shrink-0 snap-start sm:w-auto">
              <Link href={j.href} className={`${card} block h-full hover:border-impact-teal`}>
                <span className="block font-heading text-lg font-bold text-navy-shell">{j.title}</span>
                <span className="mt-1 block text-sm text-slate-700">{j.line}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Request Support or Sponsor a Hadiya" sub="Choose whether you need a confidential care package or wish to sponsor a gift for a neighbour across South Wales." tint>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`${card} border-impact-teal`}>
            <h3 className="font-heading text-lg font-bold text-teal-800">Request Confidential Support (Need Help)</h3>
            <p className="mt-1 text-sm text-slate-700">Four short steps. No documents, no public list.</p>
            <Link href="/care/request" className={`${primaryBtn} mt-4`}>Request Confidential Support</Link>
          </div>
          <div className={card}>
            <h3 className="font-heading text-lg font-bold text-navy-shell">Sponsor a Hadiya Pack (Want to Help)</h3>
            <p className="mt-1 text-sm text-slate-700">See the packs and how to pledge. No payment is taken on this site.</p>
            <Link href="/care/sponsor" className={`${outlineBtn} mt-4`}>Sponsor a Hadiya Pack</Link>
          </div>
        </div>
      </Section>

      <Section title="Community Care Services" sub="Explore our dignified care packages, seasonal gifts, and practical household support.">
        <ul role="list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.title}>
              <Link href={s.href} className={`${card} block h-full hover:border-impact-teal`}>
                <span className="block font-semibold text-navy-shell">{s.title}</span>
                <span className="mt-1 block text-sm text-slate-700">{s.line}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={PARTNERS.title} sub={PARTNERS.sub} tint>
        <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PARTNERS.items.map((p) => <li key={p} className="flex min-h-12 items-center rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-navy-shell">{p}</li>)}
        </ul>
      </Section>

      <Section title={WELLBEING.title} sub={WELLBEING.sub}>
        <ul role="list" className="grid gap-3 sm:grid-cols-3">
          {WELLBEING.cards.map((c) => (
            <li key={c.title} className={card}>
              <h3 className="font-semibold text-navy-shell">{c.title}</h3>
              <p className="mt-1 text-sm text-slate-700">{c.line}</p>
            </li>
          ))}
        </ul>
        <Link href="/care/wellbeing" className={`${primaryBtn} mt-4`}>Open Mental Wellbeing support</Link>
      </Section>

      <Section title={NETWORK.title} sub={NETWORK.sub} tint>
        <ul role="list" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {NETWORK.items.map((n) => (
            <li key={n.title} className="w-64 shrink-0 snap-start sm:w-auto">
              <a href={n.href} className={`${card} block h-full hover:border-impact-teal`}>
                <span className="block font-semibold text-navy-shell">{n.title}</span>
                <span className="mt-1 block text-sm text-slate-700">{n.line}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      {stats.length > 0 && (
        <Section title="Our Shared Community Impact" sub="See how your neighbors and local volunteers are supporting each other across South Wales.">
          <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <li key={s.l} className={card}>
                <span className="block font-heading text-3xl font-bold text-teal-800">{s.n.toLocaleString("en-GB")}</span>
                <span className="text-sm text-slate-700">{s.l}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={GRATITUDE.title} sub={GRATITUDE.sub}>
        <GratitudeWall items={noteRes.ok ? noteRes.data.items : []} apiBase={publicApiBase()} />
      </Section>

      <Section title="Frequently Asked Questions" tint>
        <div className="space-y-2">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-xl border border-slate-200 bg-white">
              <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 py-2 font-semibold text-navy-shell">{f.q}</summary>
              <p className="px-4 pb-4 text-slate-700">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section title={PRIVACY_RIBBON.title} sub={PRIVACY_RIBBON.sub}>
        <ul role="list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PRIVACY_RIBBON.points.map((p) => (
            <li key={p.title} className={card}>
              <h3 className="font-semibold text-navy-shell">{p.title}</h3>
              <p className="mt-1 text-sm text-slate-700">{p.line}</p>
            </li>
          ))}
        </ul>
        <Link href="/care/privacy" className="mt-4 inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2">{PRIVACY_RIBBON.link}</Link>
      </Section>
    </main>
  );
}
