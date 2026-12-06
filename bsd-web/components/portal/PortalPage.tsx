import HeroScene from "@/components/hub/HeroScene";
import Link from "next/link";
import { publicApiBase } from "@/lib/api";
import { getChecklist, getCounters, getZones } from "@/lib/portal-api";
import {
  CHECKLIST, ECOSYSTEM, FAQ, FLOOR_NOTE, GATEWAYS, GDPR_NOTICE, HELP_CARDS, HELP_TITLE, HERO, JOURNEY, PASS_PREVIEW, SUPPORT, UTILITIES, VARIANT_LINE,
  journeyFor, visibleCounters, type Variant,
} from "@/lib/portal";
import BinDay from "./BinDay";
import Checklist from "./Checklist";
import GuideSearch from "./GuideSearch";
import PersonaSwitch from "./PersonaSwitch";
import WhatsAppButton from "./WhatsAppButton";
import { btnGhost, btnPrimary } from "./useMember";

// MOD-004 gateway and the two pathway pages. Section order follows the client document (2.1 to 2.13).

const h2 = "font-heading text-2xl font-bold tracking-tight text-navy-shell";
const card = "card-lift flex min-h-12 flex-col rounded-xl border border-slate-200 bg-white p-4 hover:border-top-bar focus-visible:outline-top-bar";
const external = (href: string) => /^https?:/.test(href);

function Anchor({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return external(href) ? (
    <a href={href} className={className}>{children}</a>
  ) : (
    <Link href={href} className={className}>{children}</Link>
  );
}

export default async function PortalPage({ variant }: { variant: Variant }) {
  const apiBase = publicApiBase();
  const [checklist, counters, zones] = await Promise.all([getChecklist(), getCounters(), getZones()]);
  const tiles = visibleCounters(counters.ok ? counters.data : null);
  const strip = journeyFor(variant);

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-10 text-white sm:py-14">
        <HeroScene mod="portal" />
        <div className="mx-auto max-w-5xl">
          <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-teal-200 ring-1 ring-white/20">{HERO.pill}</p>
          <p className="mt-3 text-base font-medium text-teal-300">{HERO.tagline}</p>
          <h1 className="mt-2 max-w-[22ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{HERO.h1}</h1>
          <p className="mt-3 max-w-[60ch] text-lg text-slate-200">{HERO.sub}</p>
          {variant !== "gateway" && <p className="mt-2 max-w-[60ch] text-slate-300">{VARIANT_LINE[variant]}</p>}
          <p className="mt-4 max-w-[60ch] rounded-xl bg-white/[0.06] px-4 py-3 text-sm text-slate-100 ring-1 ring-white/15">{HERO.trust}</p>
          <div className="mt-6">
            <PersonaSwitch apiBase={apiBase} variant={variant} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-labelledby="journey">
          <h2 id="journey" className={h2}>{JOURNEY.title}</h2>
          <ol className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" aria-label="Journey steps">
            {strip.map((s, i) => (
              <li key={s} className="flex min-h-12 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold text-navy-shell ring-1 ring-slate-200">
                {s}
                {i < strip.length - 1 && <span aria-hidden="true" className="ml-3 text-slate-400">→</span>}
              </li>
            ))}
          </ol>
          <ul role="list" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {tiles.map((t) => (
              <li key={t.label} className="rounded-xl bg-navy-shell/95 p-4 text-white ring-1 ring-white/10">
                <p className="font-heading text-2xl font-bold text-teal-300">{t.value}</p>
                <p className="mt-1 text-xs text-slate-200">{t.label}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-600">{FLOOR_NOTE}</p>
        </section>

        <section aria-labelledby="help">
          <h2 id="help" className={h2}>{HELP_TITLE}</h2>
          <ul role="list" className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
            {HELP_CARDS.map((c) => (
              <li key={c.label} className="w-64 shrink-0 snap-start sm:w-auto">
                <Link href={c.href} className={`${card} h-full justify-center`}>
                  <span aria-hidden="true" className="text-2xl">{c.icon}</span>
                  <span className="mt-1 font-semibold text-navy-shell">{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="search">
          <h2 id="search" className="sr-only">Search the guides</h2>
          <GuideSearch apiBase={apiBase} zones={zones.ok ? zones.data.zones : []} />
        </section>

        <section id="checklist" aria-labelledby="checklist-h" className="scroll-mt-24">
          <h2 id="checklist-h" className={h2}>{CHECKLIST.title}</h2>
          <p className="mt-1 text-slate-700">{CHECKLIST.tagline}</p>
          <div className="mt-4">
            <Checklist apiBase={apiBase} items={checklist.ok ? checklist.data.items : []} mode="preview" />
          </div>
        </section>

        <section id={variant === "FAMILY" ? "family" : "support"} aria-labelledby="support-h">
          <h2 id="support-h" className={h2}>{SUPPORT.title}</h2>
          <p className="mt-1 text-slate-700">{SUPPORT.tagline}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-800">
            <li>{SUPPORT.pack}</li>
            <li>{SUPPORT.mentor}</li>
          </ul>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link href="/portal/mentor" className={btnPrimary}>{SUPPORT.mentorCta}</Link>
            <Link href="/portal/welcome-pack" className={btnGhost}>{SUPPORT.packCta}</Link>
          </div>
          <p className="mt-3 text-sm text-slate-700">{SUPPORT.note}</p>
        </section>

        <section aria-labelledby="utilities">
          <h2 id="utilities" className={h2}>{UTILITIES.title}</h2>
          <p className="mt-1 text-slate-700">{UTILITIES.tagline}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2">
            <li><BinDay apiBase={apiBase} /></li>
            {UTILITIES.cards.map((u) => (
              <li key={u.title}>
                <a href={u.href} target="_blank" rel="noopener noreferrer" className={`${card} h-full`}>
                  <span className="font-semibold text-navy-shell"><span aria-hidden="true">{u.icon}</span> {u.title}</span>
                  <span className="mt-1 text-sm text-slate-700">{u.line}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Housing, jobs and travel" className="space-y-4">
          {GATEWAYS.map((g) => (
            <div key={g.key} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-heading text-xl font-bold text-navy-shell">{g.title}</h2>
              <p className="mt-1 text-slate-800">{g.tagline}</p>
              <p className="text-sm text-slate-600">{g.sub}</p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <Link href={g.href} className={btnPrimary}>{g.cta}</Link>
                {g.key === "travel" && <a href={PASS_PREVIEW.href} className={btnGhost}>{PASS_PREVIEW.label}</a>}
              </div>
            </div>
          ))}
        </section>

        <section aria-labelledby="eco">
          <h2 id="eco" className={h2}>{ECOSYSTEM.title}</h2>
          <ul role="list" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ECOSYSTEM.links.map((l) => (
              <li key={l.label}>
                <Anchor href={l.href} className={`${card} h-full items-center justify-center text-center`}>
                  <span aria-hidden="true" className="text-2xl">{l.icon}</span>
                  <span className="mt-1 text-sm font-semibold text-navy-shell">{l.label}</span>
                </Anchor>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className={h2}>{FAQ.title}</h2>
          <div className="mt-4 space-y-2">
            {FAQ.items.map((f) => (
              <details key={f.q} className="group rounded-xl border border-slate-200 bg-white">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold text-navy-shell">
                  <span>{f.q}</span>
                  <span aria-hidden="true" className="text-slate-500 group-open:rotate-45">+</span>
                </summary>
                <p className="border-t border-slate-100 px-4 py-3 text-slate-800">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-950 ring-1 ring-teal-200">{GDPR_NOTICE}</p>
          <WhatsAppButton apiBase={apiBase} topic="GENERAL" label="Message us on WhatsApp" regarding="the Student & Newcomer Portal" />
        </section>
      </div>
    </main>
  );
}
