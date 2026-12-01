import type { Metadata } from "next";
import Link from "next/link";
import { apiGet, publicApiBase } from "@/lib/api";
import { getLang } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import { BADGE, SEARCH, TABS, apiSearchPath, fill, hitHref, type SearchForm, type SearchResult } from "@/lib/hub-home";
import { parseQuery } from "@/lib/hub-query";
import SmartSearch from "@/components/hub/home/SmartSearch";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search | BayConnect" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

// Hub search across every module (#12, #14, #15, #17). The typed text is read by the rule-based parser here, so a
// Banglish or spoken question works even without JavaScript.
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const form: SearchForm = {
    q: one(sp.q)?.slice(0, 100),
    tab: TABS.some((x) => x.key === one(sp.tab)) ? one(sp.tab) : "all",
    zone: /^zone-[1-3]$/.test(one(sp.zone) ?? "") ? one(sp.zone) : undefined,
    district: /^SA\d{1,2}$/.test(one(sp.district) ?? "") ? one(sp.district) : undefined,
    area: one(sp.area)?.slice(0, 60),
    near: /^SA\d{1,2}$/.test(one(sp.near) ?? "") ? one(sp.near) : undefined,
    miles: ["1", "5", "10"].includes(one(sp.miles) ?? "") ? one(sp.miles) : "5",
    verified: one(sp.verified) === "1",
    free: one(sp.free) === "1",
  };
  const p = parseQuery(form.q ?? "");
  // What the parser found fills in only what the visitor did not choose themselves.
  const tab = form.tab === "all" && p.tab ? p.tab : form.tab;
  const req = { ...form, q: p.text || undefined, tab, district: form.district ?? p.district ?? undefined, free: form.free || p.free, student: p.student };
  const single = tab !== "all";
  const res = await apiGet<SearchResult>(apiSearchPath(req, single ? 20 : 5));
  const groups = res.ok ? res.data.groups : [];
  const expanded = res.ok ? res.data.expanded.flatMap((e) => e.expansions) : [];

  return (
    <main>
      <section className="bg-navy-shell px-4 py-8 text-white">
        <div className="mx-auto max-w-5xl">
          <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{t(SEARCH.title, lang)}</h1>
          <div className="mt-4">
            <SmartSearch apiBase={publicApiBase()} initial={form} live />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h2 className="font-heading text-xl font-bold text-navy-shell dark:text-white">{form.q ? fill(t(SEARCH.resultsFor, lang), { q: form.q }) : t(SEARCH.latest, lang)}</h2>
        {form.q && p.text && p.text !== form.q.toLowerCase() && <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{fill(t(SEARCH.understood, lang), { q: p.text })}</p>}
        {expanded.length > 0 && <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{fill(t(SEARCH.also, lang), { w: expanded.join(", ") })}</p>}
        {!res.ok && res.reason !== "build" ? (
          <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-950">{t(SEARCH.failed, lang)}</p>
        ) : groups.length === 0 ? (
          <p className="mt-6 text-slate-700 dark:text-slate-300">{t(SEARCH.none, lang)}</p>
        ) : (
          <div className="mt-6 space-y-8">
            {groups.map((g) => (
              <section key={g.module} aria-labelledby={`g-${g.module}`}>
                <h3 id={`g-${g.module}`} className="font-heading text-sm font-bold uppercase tracking-wide text-top-bar dark:text-sky-300">{BADGE[g.module].icon} {t(BADGE[g.module].label, lang)}</h3>
                <ul role="list" className="mt-2 grid gap-3 sm:grid-cols-2">
                  {g.items.map((h) => {
                    const href = hitHref(h);
                    const body = (
                      <>
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">{BADGE[h.module].icon} {t(BADGE[h.module].label, lang)}</span>
                          {h.district && <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">[{h.district}]</span>}
                          {h.verified && <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">✓ {t(SEARCH.verifiedBadge, lang)}</span>}
                        </span>
                        <span className="mt-1 font-semibold text-navy-shell dark:text-white">{h.title}</span>
                        {h.line && <span className="mt-0.5 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">{h.line}</span>}
                      </>
                    );
                    const cls = "card-lift flex min-h-12 flex-col rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900";
                    return <li key={h.id}>{href.startsWith("/") ? <Link href={href} className={cls}>{body}</Link> : <a href={href} className={cls}>{body}</a>}</li>;
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
