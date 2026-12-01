"use client";

import { useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/hub/LangProvider";
import { useMember } from "@/components/portal/useMember";
import { saveOnboarding } from "@/lib/member-api";
import { COMMUNITY, ESSENTIALS, HOME, ONBOARD, orderCards, recommended, type HubCard, type Need, type Role } from "@/lib/hub-home";
import { ZONES } from "@/lib/content";
import { t, type Lang } from "@/lib/i18n";

// The first sign-in card (3 questions, skippable, saved on the account) and Sections 3 and 4. The answers move the most
// relevant hub cards to the front of each section and mark them. Signed out visitors see the document's order.

const DISTRICTS = ZONES.flatMap((z) => z.districts);
const chip = (on: boolean) =>
  `press min-h-12 rounded-full px-4 text-sm font-semibold ring-1 ${on ? "bg-top-bar text-white ring-top-bar" : "bg-white text-navy-shell ring-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-white dark:ring-slate-600"}`;

function Go({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith("/") ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
}

function Card({ c, lang, star }: { c: HubCard; lang: Lang; star: boolean }) {
  return (
    <li className={`card-lift flex flex-col rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900 ${star ? "border-top-bar ring-2 ring-top-bar/40" : "border-slate-200 dark:border-slate-700"}`}>
      {star && <p className="mb-2 inline-flex self-start rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-900">★ {t(HOME.recommended, lang)}</p>}
      <h3 className="font-heading text-lg font-bold">
        <Go href={c.href} className="text-navy-shell hover:underline dark:text-white"><span aria-hidden="true">{c.icon}</span> {t(c.name, lang)}</Go>
      </h3>
      <p className="mt-1 text-slate-700 dark:text-slate-300">{t(c.line, lang)}</p>
      <ul role="list" className={`mt-3 flex flex-wrap gap-2 ${c.dual ? "flex-col sm:flex-row" : ""}`}>
        {c.pills.map((p) => (
          <li key={p.label.en} className={c.dual ? "flex-1" : ""}>
            <Go href={p.href} className={`press inline-flex min-h-12 flex-col justify-center rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-semibold text-navy-shell hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${c.dual ? "w-full" : ""}`}>
              {t(p.label, lang)}
              {p.note && <span className="text-xs font-normal text-slate-700 dark:text-slate-300">{t(p.note, lang)}</span>}
            </Go>
          </li>
        ))}
      </ul>
    </li>
  );
}

function Section({ id, caption, title, sub, cards, keys, lang }: { id: string; caption: string; title: string; sub: string; cards: HubCard[]; keys: string[]; lang: Lang }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-wide text-top-bar dark:text-sky-300">{caption}</p>
        <h2 id={`${id}-h`} className="mt-1 font-heading text-2xl font-bold tracking-tight text-navy-shell dark:text-white">{title}</h2>
        <p className="mt-1 max-w-[65ch] text-slate-700 dark:text-slate-300">{sub}</p>
        <ul role="list" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orderCards(cards, keys).map((c) => <Card key={c.key} c={c} lang={lang} star={keys.slice(0, 3).includes(c.key)} />)}
        </ul>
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
