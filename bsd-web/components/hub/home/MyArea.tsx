"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/hub/LangProvider";
import { useMember } from "@/components/portal/useMember";
import { binLink } from "@/lib/portal-api";
import { BADGE, DROP_STATE, HOME, daysUntil, fill, hitHref, type Hit, type SearchResult } from "@/lib/hub-home";
import type { DropIn } from "@/lib/resources";
import { t } from "@/lib/i18n";

// Section 5: one postcode gives the council bin page (Smart Bin Day, as on /portal), the drop-ins in that district with
// their live open state (as on /resources), and the newest listings, next event and volunteer tasks there. The postcode
// stays on this page: it is only sent to the API as the district query, never saved.

const box = "rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900";
const h3 = "font-heading font-bold text-navy-shell dark:text-white";
const stateStyle = { OPEN_NOW: "bg-emerald-100 text-emerald-900", TODAY: "bg-amber-100 text-amber-950", LATER: "bg-slate-200 text-slate-900", TBC: "bg-slate-200 text-slate-900" } as const;

type Area = { district: string; bin: { council: string; url: string } | null; drops: DropIn[]; hits: Hit[] };

export default function MyArea({ apiBase }: { apiBase: string }) {
  const lang = useLang();
  const { member } = useMember(apiBase);
  const [pc, setPc] = useState("");
  const [area, setArea] = useState<Area | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // A signed in member starts with their own postcode (or the sector they picked on the welcome card).
  useEffect(() => {
    if (member && !pc) setPc(member.postcode || member.onboarding?.sector || "");
  }, [member]); // eslint-disable-line react-hooks/exhaustive-deps

  async function show(e: React.FormEvent) {
    e.preventDefault();
    const m = /^(SA\d{1,2})(\d[A-Z]{2})?$/.exec(pc.toUpperCase().replace(/\s+/g, ""));
    if (!m) return setError(t(HOME.areaBad, lang));
    setError("");
    setBusy(true);
    const district = m[1]!;
    const [bin, drops, found] = await Promise.all([
      m[2] ? binLink(apiBase, pc).catch(() => null) : Promise.resolve(null),
      fetch(`${apiBase}/resources/dropins`).then((r) => (r.ok ? (r.json() as Promise<{ items: DropIn[] }>) : { items: [] })).catch(() => ({ items: [] as DropIn[] })),
      fetch(`${apiBase}/hub/search?district=${district}&modules=market,housing,jobs,events,volunteer&limit=3`).then((r) => (r.ok ? (r.json() as Promise<SearchResult>) : null)).catch(() => null),
    ]);
    // Drop-ins in the district first; if there are none, the ones open now anywhere.
    const local = drops.items.filter((d) => d.district === district);
    setArea({ district, bin, drops: (local.length ? local : drops.items.filter((d) => d.state === "OPEN_NOW")).slice(0, 3), hits: found?.groups.flatMap((g) => g.items) ?? [] });
    setBusy(false);
  }

  const of = (...mods: Hit["module"][]) => area?.hits.filter((h) => mods.includes(h.module)) ?? [];
  const nextEvent = of("events")[0];
  const days = nextEvent?.when ? daysUntil(nextEvent.when) : null;
  const none = <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{t(HOME.nothingYet, lang)}</p>;
  const list = (hits: Hit[]) =>
    hits.length ? (
      <ul role="list" className="mt-1">
        {hits.map((h) => (
          <li key={h.module + h.id}>
            <A href={hitHref(h)}>{BADGE[h.module].icon} {h.title}</A>
          </li>
        ))}
      </ul>
    ) : none;

  return (
    <div>
      <form onSubmit={show} className="flex flex-wrap items-end gap-2">
        <label htmlFor="area-pc" className="w-full text-sm font-semibold text-slate-800 dark:text-slate-200">{t(HOME.areaLabel, lang)}</label>
        <input id="area-pc" value={pc} onChange={(e) => setPc(e.target.value)} placeholder="SA1 1HE" maxLength={10} autoComplete="postal-code" className="min-h-12 w-40 rounded-xl border border-slate-400 bg-white px-4 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
        <button type="submit" disabled={busy} className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell disabled:opacity-60">{t(HOME.areaGo, lang)}</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {area && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          <section className={box}>
            <h3 className={h3}>🗑️ {t(HOME.bin, lang)}</h3>
            {area.bin ? (
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {fill(t(HOME.binLine, lang), { council: area.bin.council })}{" "}
                <a href={area.bin.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-semibold text-top-bar underline dark:text-sky-300">{t(HOME.binOpen, lang)}</a>
              </p>
            ) : (
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{t(HOME.areaBad, lang)}</p>
            )}
          </section>
          <section className={box}>
            <h3 className={h3}>📍 {t(HOME.dropIn, lang)}</h3>
            {area.drops.length ? (
              <ul role="list" className="mt-1 space-y-2">
                {area.drops.map((d) => (
                  <li key={d.id} className="text-sm text-slate-800 dark:text-slate-200">
                    <span className="font-semibold">{d.name}</span> <span className="text-slate-700 dark:text-slate-300">({d.district || d.location})</span>{" "}
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${stateStyle[d.state]}`}>{t(DROP_STATE[d.state], lang)}</span>
                  </li>
                ))}
              </ul>
            ) : none}
          </section>
          <section className={box}>
            <h3 className={h3}>🛍️ {t(HOME.listings, lang)} ({area.district})</h3>
            {list(of("jobs", "market", "housing"))}
          </section>
          <section className={box}>
            <h3 className={h3}>📅 {t(HOME.event, lang)}</h3>
            {nextEvent ? (
              <p className="mt-1 text-sm">
                <A href={hitHref(nextEvent)}>{nextEvent.title}</A>
                {days !== null && <span className="ml-1 font-bold text-amber-800 dark:text-amber-300">{days <= 0 ? t(HOME.today, lang) : days === 1 ? t(HOME.tomorrow, lang) : fill(t(HOME.inDays, lang), { n: days })}</span>}
              </p>
            ) : none}
          </section>
          <section className={box}>
            <h3 className={h3}>🤝 {t(HOME.volunteer, lang)}</h3>
            {list(of("volunteer"))}
          </section>
        </div>
      )}
    </div>
  );
}

function A({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "inline-flex min-h-12 items-center text-sm font-semibold text-top-bar hover:underline dark:text-sky-300";
  return href.startsWith("/") ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>;
}
