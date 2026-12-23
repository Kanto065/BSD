import type { Metadata } from "next";
import { ArrowLeftRight, Check, ChevronRight } from "lucide-react";
import { apiGet, publicApiBase } from "@/lib/api";
import { tile } from "@/components/care/ui";
import HeroScene from "@/components/hub/HeroScene";
import { A, Block, Faq, Ribbon, btnGhostDark, btnLight, btnOutline } from "@/components/hub/ui";
import DashboardMini from "@/components/impact/DashboardMini";
import OppFeed from "@/components/impact/OppFeed";
import { BARTERS, COPY, ECOSYSTEM, FAQ, STEPS, TIER_TEXT, WAYS, type Board, type Gratitude, type Metrics } from "@/lib/impact";

import { SITES } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Impact & Volunteer Hub | BayConnect", description: COPY.sub };

const teams = [["SA1", "Swansea Central"], ["SA8", "Neath Port Talbot"], ["SA14", "Carmarthenshire"]] as const;

export default async function Page() {
  const [m, b, g, w] = await Promise.all([
    apiGet<Metrics>("/impact/metrics"), apiGet<Board>("/impact/leaderboard"), apiGet<{ items: Gratitude[] }>("/impact/gratitude"), apiGet<{ items: string[] }>("/impact/wall"),
  ]);
  const metrics = m.ok ? [
    [m.data.hours, "Hours Logged across SA1–SA34"],
    [m.data.carePacks, "Care Packs Delivered"],
    [m.data.businesses, "Local Businesses Mapped & Verified"],
    [m.data.references, "Official UK References Issued"],
    [m.data.students, "Active Student Members"],
    [m.data.activeVolunteers, "Active Field Volunteers"],
  ] as const : [];
  const regionalTeams = b.ok ? teams.map(([zone, name]) => ({ zone, name, count: b.data.teams[zone] })) : [];
  const leaders = b.ok ? b.data.top : [];
  const gratitude = g.ok ? g.data.items : [];
  const wall = w.ok ? w.data.items : [];
  const openTasks = m.ok ? m.data.openFieldTasks ?? 0 : 0;
  const hasTeams = regionalTeams.some((t) => t.count > 0);

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell text-white">
        <HeroScene mod="impact" />
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[26ch] font-heading text-3xl font-bold tracking-tight motion-safe:animate-rise sm:text-5xl">{COPY.h1}</h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <A href="/volunteer/dashboard" className={btnLight}>Join as a Volunteer</A>
            <A href="#tasks" className={btnGhostDark}>Browse Opportunities</A>
          </div>
          <Ribbon items={COPY.ribbon} />
        </div>
      </section>

      <Block id="tasks" title="Volunteer Opportunities">
        <OppFeed apiBase={publicApiBase()} />
      </Block>

      <Block id="ways" title="Ways You Can Make An Impact" sub="Explore the different ways volunteers contribute across South Wales." tint>
        <ul role="list" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {WAYS.map((x) => (
            <li key={x.title} className="min-w-0">
              <A href={x.href} className="press block h-full rounded-2xl border border-slate-200 bg-white p-5 hover:border-impact-teal">
                <span className="block font-semibold text-navy-shell">{x.title}</span>
                <span className="mt-1 block text-sm text-slate-600">{x.text}</span>
                <span className="mt-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-navy-shell">{x.href === "#tasks" && openTasks > 0 ? `${openTasks} open field task${openTasks === 1 ? "" : "s"} in SA1–SA34` : x.chip}</span>
              </A>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="dashboard" title="Your Volunteer Dashboard" sub="Track hours, badges, references, and community rewards.">
        <DashboardMini apiBase={publicApiBase()} />
        <A href={SITES.card.origin} className={`${btnOutline} mt-4`}>Open Full Digital Privilege Pass (card.bsd.wales)</A>
      </Block>

      <Block id="skills" title="Peer Skill Exchange & Time Bank" tint>
        <ul role="list" className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {BARTERS.map(([give, get]) => (
            <li key={give} className="min-w-0">
              <A href={`/volunteer/skills?title=${encodeURIComponent(`${give} for ${get}`)}`} className={`${tile} h-full hover:border-impact-teal`}>
                <span className="min-w-0 font-semibold text-navy-shell">{give} <ArrowLeftRight className="inline size-4 text-teal-700" aria-label="for" /> {get}</span>
                <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
              </A>
            </li>
          ))}
        </ul>
        <A href="/volunteer/skills" className={btnOutline}>Open the Time Bank</A>
      </Block>

      <Block id="how" title="How It Works">
        <ol role="list" className="grid list-decimal gap-x-8 gap-y-2 pl-5 font-semibold text-navy-shell sm:grid-cols-2">
          {STEPS.map((s) => <li key={s.title}>{s.title}</li>)}
        </ol>
      </Block>

      <Block id="references" title="Career References & Certification Centre" tint>
        <ul role="list" className="flex flex-wrap gap-2">
          {TIER_TEXT.map((t) => <li key={t.title} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-navy-shell">{t.title}</li>)}
        </ul>
        <A href="/verify" className={`${btnOutline} mt-4`}>Verify a Certificate</A>
      </Block>

      <Block id="ukvi" title="Student Visa Compliance Support Framework">
        <ul role="list" className="space-y-2 text-slate-800">
          {[
            "Term-time tracking uses the term dates held by BayConnect admins.",
            "At 17 hours a week of part-time work plus volunteering, an amber warning shows.",
            "At 19.5 hours, new field tasks lock automatically.",
          ].map((point) => (
            <li key={point} className="flex items-start gap-2">
              <Check className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />{point}
            </li>
          ))}
        </ul>
        <p role="note" className="mt-3 rounded-xl border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950">{COPY.compliance}</p>
      </Block>

      {metrics.some(([value]) => value > 0) && (
        <Block id="metrics" title="Live Social Impact Metrics" tint>
          <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {metrics.map(([value, label]) => (
              <li key={label}>
                <span className="block font-heading text-2xl font-bold text-navy-shell">{value.toLocaleString("en-GB")}</span>
                <span className="text-sm text-slate-600">{label}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {(hasTeams || leaders.length > 0 || gratitude.length > 0 || wall.length > 0) && (
        <Block id="champions" title="Community Champions, Local Teams & Impact Wall">
          {wall.length > 0 && (
            <ul role="list" aria-label="Live Small Community Impact Wall" className="mb-4 space-y-1 text-slate-800">
              {wall.map((x, i) => <li key={i} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-teal-700" aria-hidden="true" />{x}</li>)}
            </ul>
          )}
          {hasTeams && (
            <ul role="list" className="flex flex-wrap gap-2">
              {regionalTeams.map(({ zone, name, count }) => (
                <li key={zone} className="rounded-full bg-slate-100 px-4 py-2 text-sm text-navy-shell">{zone} {name} Team · {count} volunteer{count === 1 ? "" : "s"}</li>
              ))}
            </ul>
          )}
          {leaders.length > 0 && (
            <>
              <h3 className="mt-4 font-semibold text-navy-shell">Monthly Leaderboard (Identity Protected)</h3>
              <ol role="list" className="mt-2 space-y-1 text-slate-800">
                {leaders.map((t) => <li key={t.rank}>{t.label} · {t.hours} Hours Logged{!!t.badges?.length && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-sm font-semibold text-navy-shell">{t.badges.join(", ")}</span>}</li>)}
              </ol>
              <A href="/volunteer/dashboard" className="mt-2 inline-flex min-h-12 items-center font-semibold text-top-bar underline">Show My Personal Ranking in Profile</A>
            </>
          )}
          {gratitude.length > 0 && (
            <>
              <h3 className="mt-4 font-semibold text-navy-shell">Anonymous Wall of Gratitude</h3>
              <ul role="list" className="mt-2 space-y-2">
                {gratitude.map((x) => <li key={x.id} className="text-slate-800">&ldquo;{x.message}&rdquo; <span className="text-sm text-slate-600">{x.badge}</span></li>)}
              </ul>
            </>
          )}
        </Block>
      )}

      <Block id="faq" title="Frequently Asked Questions" tint><Faq items={FAQ} /></Block>

      <Block id="ecosystem" title="Connected BayConnect Ecosystem Services">
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ECOSYSTEM.filter((e) => e.href !== "/volunteer").map((e) => (
            <li key={e.href} className="min-w-0">
              <A href={e.href} className={`${tile} hover:border-impact-teal`}>
                <span className="min-w-0">
                  <span className="block font-semibold text-navy-shell">{e.title}</span>
                  <span className="block truncate text-sm text-slate-600">{e.text}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
              </A>
            </li>
          ))}
        </ul>
      </Block>
    </main>
  );
}
