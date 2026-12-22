"use client";

import { useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/hub/LangProvider";
import { useMember } from "@/components/portal/useMember";
import { saveOnboarding } from "@/lib/member-api";
import { COMMUNITY, ESSENTIALS, HOME, ONBOARD, orderCards, recommended, type HubCard, type Need, type Role } from "@/lib/hub-home";
import { ZONES } from "@/lib/content";
import { t, type Lang } from "@/lib/i18n";
import SpotlightCard from "@/components/rb/SpotlightCard";
import Reveal from "@/components/Reveal";
import { ChevronRight } from "lucide-react";
import { MODULES, ModuleTile, type ModuleKey } from "@/components/hub/modules";

// The first sign-in card (3 questions, skippable, saved on the account) and Sections 3 and 4. The answers move the most
// relevant hub cards to the front of each section and mark them. Signed out visitors see the document's order.

const DISTRICTS = ZONES.flatMap((z) => z.districts);
const chip = (on: boolean) =>
  `press min-h-12 rounded-full px-4 text-sm font-semibold ring-1 ${on ? "bg-top-bar text-white ring-top-bar" : "bg-white text-navy-shell ring-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-white dark:ring-slate-600"}`;

function Go({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith("/") ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
}

/** One module: tile, name and one line. The whole card opens the module; its shortcuts live on the module page. */
function Card({ c, lang, star }: { c: HubCard; lang: Lang; star: boolean }) {
  const m = MODULES[c.key as ModuleKey];
  return (
    <li className="min-w-0">
      <SpotlightCard
        theme="light"
        spotlightColor={m?.hex}
        intensity={0.5}
        borderGlow={0.9}
        className={`press flex h-full items-center gap-3 !rounded-2xl !p-4 before:absolute before:inset-x-5 before:top-0 before:h-1 before:rounded-b-full ${m?.line ?? ""}`}
        style={{ "--spotlight-card-surface": "var(--card-surface)", "--spotlight-card-border": star ? "#005A8C" : "var(--card-border)" } as React.CSSProperties}
      >
        {m && <ModuleTile m={c.key as ModuleKey} />}
        <div className="min-w-0 flex-1">
          <h3 className="font-heading font-semibold leading-snug">
            <Go href={c.href} className="text-navy-shell after:absolute after:inset-0 after:content-[''] dark:text-white">{t(c.name, lang)}</Go>
          </h3>
          <p className="truncate text-sm text-slate-600 dark:text-slate-400">{star ? t(HOME.recommended, lang) : t(c.line, lang)}</p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
      </SpotlightCard>
    </li>
  );
}

function Section({ id, title, cards, keys, lang }: { id: string; title: string; cards: HubCard[]; keys: string[]; lang: Lang }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Reveal>
          <h2 id={`${id}-h`} className="font-heading text-2xl font-semibold tracking-tight text-navy-shell sm:text-3xl dark:text-white">{title}</h2>
        </Reveal>
        <Reveal delay={0.08}>
          <ul role="list" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {orderCards(cards, keys).map((c) => <Card key={c.key} c={c} lang={lang} star={keys.slice(0, 3).includes(c.key)} />)}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

export default function PersonalHubs({ apiBase }: { apiBase: string }) {
  const lang = useLang();
  const { member, setMember } = useMember(apiBase);
  const [role, setRole] = useState<Role | null>(null);
  const [sector, setSector] = useState("");
  const [need, setNeed] = useState<Need | null>(null);
  const [failed, setFailed] = useState(false);
  const keys = recommended(member?.onboarding);
  const ask = member && member.onboarding && !member.onboarding.done;

  async function send(body: Parameters<typeof saveOnboarding>[1]) {
    setFailed(false);
    try {
      setMember((await saveOnboarding(apiBase, body)).user);
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      {ask && (
        <section aria-labelledby="onboard-h" className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
          <form
            className="rounded-2xl border border-sky-200 bg-sky-50 p-5 motion-safe:animate-rise dark:border-sky-800 dark:bg-slate-900"
            onSubmit={(e) => {
              e.preventDefault();
              if (role && need) void send({ role, sector: sector || null, need });
            }}
          >
            <h2 id="onboard-h" className="font-heading text-xl font-bold text-navy-shell dark:text-white">{t(ONBOARD.title, lang)}</h2>
            <p className="text-slate-700 dark:text-slate-300">{t(ONBOARD.sub, lang)}</p>
            <fieldset className="mt-4">
              <legend className="font-semibold text-slate-900 dark:text-slate-100">1. {t(ONBOARD.who, lang)}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(ONBOARD.roles) as Role[]).map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)} className={chip(role === r)}>{t(ONBOARD.roles[r], lang)}</button>)}
              </div>
            </fieldset>
            <label htmlFor="onboard-sector" className="mt-4 block font-semibold text-slate-900 dark:text-slate-100">2. {t(ONBOARD.sector, lang)}</label>
            <select id="onboard-sector" value={sector} onChange={(e) => setSector(e.target.value)} className="mt-2 min-h-12 w-40 rounded-xl border border-slate-400 bg-white px-3 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
              <option value="">{t(ONBOARD.choose, lang)}</option>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select>
            <fieldset className="mt-4">
              <legend className="font-semibold text-slate-900 dark:text-slate-100">3. {t(ONBOARD.need, lang)}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(ONBOARD.needs) as Need[]).map((n) => <button key={n} type="button" aria-pressed={need === n} onClick={() => setNeed(n)} className={chip(need === n)}>{t(ONBOARD.needs[n], lang)}</button>)}
              </div>
            </fieldset>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="submit" disabled={!role || !need} className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell disabled:opacity-50">{t(ONBOARD.save, lang)}</button>
              <button type="button" onClick={() => void send({ skip: true })} className="press inline-flex min-h-12 items-center rounded-full px-6 font-semibold text-top-bar ring-1 ring-top-bar dark:text-sky-300 dark:ring-sky-300">{t(ONBOARD.skip, lang)}</button>
            </div>
            {failed && <p role="alert" className="mt-2 text-sm text-red-700">{t(ONBOARD.failed, lang)}</p>}
          </form>
        </section>
      )}
      <Section id="hubs" title={t(HOME.s3Title, lang)} cards={ESSENTIALS} keys={keys} lang={lang} />
      <div className="bg-white dark:bg-slate-950">
        <Section id="community" title={t(HOME.s4Title, lang)} cards={COMMUNITY} keys={keys} lang={lang} />
      </div>
    </>
  );
}
