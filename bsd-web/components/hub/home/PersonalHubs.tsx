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
import { MODULES, ModuleTile, plain, type ModuleKey } from "@/components/hub/modules";

// The first sign-in card (3 questions, skippable, saved on the account) and Sections 3 and 4. The answers move the most
// relevant hub cards to the front of each section and mark them. Signed out visitors see the document's order.

const DISTRICTS = ZONES.flatMap((z) => z.districts);
const chip = (on: boolean) =>
  `press min-h-12 rounded-full px-4 text-sm font-semibold ring-1 ${on ? "bg-top-bar text-white ring-top-bar" : "bg-white text-navy-shell ring-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-white dark:ring-slate-600"}`;

function Go({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith("/") ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
}

function Card({ c, lang, star }: { c: HubCard; lang: Lang; star: boolean }) {
  const m = MODULES[c.key as ModuleKey];
  const shown = c.dual ? c.pills : c.pills.slice(0, 3);
  const rest = c.dual ? [] : c.pills.slice(3);
  const pill = (p: HubCard["pills"][number]) => (
    <Go href={p.href} className={`press inline-flex min-h-11 flex-col justify-center rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${c.dual ? "w-full" : ""}`}>
      {plain(t(p.label, lang))}
      {p.note && <span className="text-xs font-normal text-slate-600 dark:text-slate-400">{t(p.note, lang)}</span>}
    </Go>
  );
  return (
    <li>
      <SpotlightCard
        theme="light"
        spotlightColor={m?.hex}
        intensity={0.5}
        borderGlow={0.9}
        className={`flex h-full flex-col !rounded-2xl !p-5 before:absolute before:inset-x-5 before:top-0 before:h-1 before:rounded-b-full ${m?.line ?? ""}`}
        style={{ "--spotlight-card-surface": "var(--card-surface)", "--spotlight-card-border": star ? "#005A8C" : "var(--card-border)" } as React.CSSProperties}
      >
        {star && <p className="mb-3 inline-flex self-start rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-900">{t(HOME.recommended, lang)}</p>}
        <div className="flex items-center gap-3">
          {m && <ModuleTile m={c.key as ModuleKey} />}
          <h3 className="font-heading text-lg font-semibold leading-snug">
            <Go href={c.href} className="text-navy-shell hover:underline dark:text-white">{t(c.name, lang)}</Go>
          </h3>
        </div>
        <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{t(c.line, lang)}</p>
        <ul role="list" className={`mt-4 flex flex-wrap gap-2 ${c.dual ? "flex-col sm:flex-row" : ""}`}>
          {shown.map((p) => <li key={p.label.en} className={c.dual ? "flex-1" : ""}>{pill(p)}</li>)}
          {rest.length > 0 && (
            <li>
              <details className="group">
                <summary className="press inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg px-3 text-sm font-medium text-top-bar hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800">+{rest.length}</summary>
                <ul role="list" className="mt-2 flex flex-wrap gap-2">{rest.map((p) => <li key={p.label.en}>{pill(p)}</li>)}</ul>
              </details>
            </li>
          )}
        </ul>
      </SpotlightCard>
    </li>
  );
}

function Section({ id, caption, title, sub, cards, keys, lang }: { id: string; caption: string; title: string; sub: string; cards: HubCard[]; keys: string[]; lang: Lang }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Reveal>
          <p className="text-sm font-medium text-top-bar dark:text-sky-300">{caption}</p>
          <h2 id={`${id}-h`} className="mt-1 font-heading text-2xl font-semibold tracking-tight text-navy-shell sm:text-3xl dark:text-white">{title}</h2>
          <p className="mt-2 max-w-[60ch] text-slate-600 dark:text-slate-400">{sub}</p>
        </Reveal>
        <Reveal delay={0.08}>
          <ul role="list" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      <Section id="hubs" caption={t(HOME.s3Caption, lang)} title={t(HOME.s3Title, lang)} sub={t(HOME.s3Sub, lang)} cards={ESSENTIALS} keys={keys} lang={lang} />
      <div className="bg-white dark:bg-slate-950">
        <Section id="community" caption={t(HOME.s4Caption, lang)} title={t(HOME.s4Title, lang)} sub={t(HOME.s4Sub, lang)} cards={COMMUNITY} keys={keys} lang={lang} />
      </div>
    </>
  );
}
