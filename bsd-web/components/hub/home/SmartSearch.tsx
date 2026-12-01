"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mic, Search, Target } from "lucide-react";
import { useLang } from "@/components/hub/LangProvider";
import { BADGE, MAIN_TABS, SEARCH, TABS, apiSearchPath, fill, hitHref, type SearchForm, type SearchResult } from "@/lib/hub-home";
import { parseQuery } from "@/lib/hub-query";
import { nearestDistrict } from "@/lib/near-api";
import { ZONES } from "@/lib/content";
import { t } from "@/lib/i18n";

// Hub smart search (homepage hero and /search): text or voice, Near Me, module tabs (a select on phones), the advanced
// filter drawer and a live suggestion list grouped by module. Voice uses the browser's own speech recognition, so the
// mic is hidden where the browser has none. Nothing typed or spoken is stored.

type Recognition = { lang: string; interimResults: boolean; start: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null };
type RecognitionCtor = new () => Recognition;
const speechCtor = (): RecognitionCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const DISTRICTS = ZONES.flatMap((z) => z.districts);
const field = "min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";
const iconBtn = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold";

export function toQuery(f: SearchForm): string {
  const qs = new URLSearchParams();
  for (const k of ["q", "tab", "zone", "district", "area", "near", "miles"] as const) if (f[k] && !(k === "tab" && f.tab === "all") && !(k === "miles" && f.miles === "5")) qs.set(k, f[k]!);
  if (f.verified) qs.set("verified", "1");
  if (f.free) qs.set("free", "1");
  return qs.toString();
}

export default function SmartSearch({ apiBase, initial = {}, live = false }: { apiBase: string; initial?: SearchForm; live?: boolean }) {
  const lang = useLang();
  const router = useRouter();
  const [f, setF] = useState<SearchForm>({ tab: "all", miles: "5", ...initial });
  const [sugg, setSugg] = useState<SearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [mic, setMic] = useState<RecognitionCtor | null>(null);
  const [status, setStatus] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const set = (p: Partial<SearchForm>) => setF((x) => ({ ...x, ...p }));

  useEffect(() => setMic(() => speechCtor()), []);

  // Debounced suggestions. An older answer never replaces a newer one.
  useEffect(() => {
    const q = (f.q ?? "").trim();
    if (q.length < 2) return setSugg(null);
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      const p = parseQuery(q);
      try {
        const res = await fetch(`${apiBase}${apiSearchPath({ ...f, q: p.text || q, student: p.student }, 3)}`, { signal: ctl.signal });
        if (res.ok) setSugg((await res.json()) as SearchResult);
      } catch {
        // Suggestions are optional, the search button still works.
      }
    }, 300);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [f, apiBase]);

  const go = (over: Partial<SearchForm> = {}) => {
    setOpen(false);
    router.push(`/search?${toQuery({ ...f, ...over })}`);
  };

  const nearMe = () => {
    if (!("geolocation" in navigator)) return setStatus(t(SEARCH.noGps, lang));
    setStatus(t(SEARCH.locating, lang));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const near = nearestDistrict({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus(fill(t(SEARCH.nearArea, lang), { d: near }));
        set({ near });
        go({ near });
      },
      () => setStatus(t(SEARCH.noGps, lang)),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const listen = () => {
    if (!mic) return;
    const r = new mic();
    r.lang = lang === "bn" ? "bn-BD" : "en-GB";
    r.interimResults = false;
    r.onresult = (e) => {
      const q = e.results[0]?.[0]?.transcript ?? "";
      set({ q });
      setStatus("");
      if (q) go({ q });
    };
    r.onerror = () => setStatus(t(SEARCH.voiceFailed, lang));
    setStatus(t(SEARCH.listening, lang));
    r.start();
  };

  const pickTab = (tab: string) => {
    set({ tab });
    if (live) go({ tab });
  };

  const localities = (f.zone ? ZONES.filter((z) => z.slug === f.zone) : ZONES).flatMap((z) => z.localities);
  const tabLabel = (k: string) => t(TABS.find((x) => x.key === k)!.label, lang);

  return (
    <div ref={box} className="relative" onBlur={(e) => !box.current?.contains(e.relatedTarget as Node) && setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <form role="search" aria-label={t(SEARCH.label, lang)} onSubmit={(e) => { e.preventDefault(); go(); }}>
        <div className="rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <label htmlFor="hub-q" className="sr-only">{t(SEARCH.label, lang)}</label>
          <div className="flex items-center gap-2">
            <Search className="ml-2 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
            <input
              id="hub-q"
              type="search"
              value={f.q ?? ""}
              onChange={(e) => { set({ q: e.target.value }); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder={t(SEARCH.placeholder, lang)}
              autoComplete="off"
              aria-autocomplete="list"
              aria-controls="hub-suggest"
              aria-expanded={open && !!sugg?.groups.length}
              maxLength={100}
              className="min-h-12 w-full min-w-0 bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400"
            />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <button type="button" onClick={nearMe} className={`${iconBtn} text-top-bar hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800`}>
              <Target className="h-5 w-5" aria-hidden="true" />{t(SEARCH.nearMe, lang)}
            </button>
            {mic && (
              <button type="button" onClick={listen} className={`${iconBtn} text-top-bar hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800`}>
                <Mic className="h-5 w-5" aria-hidden="true" />{t(SEARCH.voice, lang)}
              </button>
            )}
            <button type="submit" className={`${iconBtn} ml-auto bg-top-bar px-6 text-white hover:bg-navy-shell`}>{t(SEARCH.go, lang)}</button>
          </div>
        </div>
        <p className="mt-1 min-h-5 text-sm text-slate-200" role="status">{status}</p>

        {/* Multi-tab switcher: tabs from sm up, one select on phones. */}
        <div className="mt-2">
          <label htmlFor="hub-tab" className="sr-only">{t(SEARCH.tabsLabel, lang)}</label>
          <select id="hub-tab" value={f.tab} onChange={(e) => pickTab(e.target.value)} className={`${field} sm:hidden`}>
            {TABS.map((x) => <option key={x.key} value={x.key}>{t(x.label, lang)}</option>)}
          </select>
          <div role="group" aria-label={t(SEARCH.tabsLabel, lang)} className="hidden flex-wrap items-center gap-2 sm:flex">
            {TABS.slice(0, MAIN_TABS).map((x) => (
              <button key={x.key} type="button" aria-pressed={f.tab === x.key} onClick={() => pickTab(x.key)} className={`press min-h-12 rounded-full px-4 text-sm font-semibold ${f.tab === x.key ? "bg-white text-navy-shell" : "bg-white/10 text-white ring-1 ring-white/30 hover:bg-white/20"}`}>
                {t(x.label, lang)}
              </button>
            ))}
            <label className="sr-only" htmlFor="hub-more">{t(SEARCH.more, lang)}</label>
            <select id="hub-more" value={TABS.slice(MAIN_TABS).some((x) => x.key === f.tab) ? f.tab : ""} onChange={(e) => e.target.value && pickTab(e.target.value)} className="min-h-12 rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/30 [&>option]:text-slate-900">
              <option value="">{t(SEARCH.more, lang)} ▾</option>
              {TABS.slice(MAIN_TABS).map((x) => <option key={x.key} value={x.key}>{t(x.label, lang)}</option>)}
            </select>
          </div>
        </div>

        <details className="mt-3 rounded-2xl bg-white/10 ring-1 ring-white/20 [&_label]:text-slate-100">
          <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 text-sm font-semibold text-white">{t(SEARCH.filters, lang)} ▾</summary>
          <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-semibold">📍 {t(SEARCH.zone, lang)}
              <select value={f.zone ?? ""} onChange={(e) => set({ zone: e.target.value || undefined, area: undefined })} className={`${field} mt-1`}>
                <option value="">{t(SEARCH.zoneAll, lang)}</option>
                {ZONES.map((z, i) => <option key={z.slug} value={z.slug}>{t(SEARCH.zones[i]!, lang)}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">{t(SEARCH.postcode, lang)}
              <select value={f.district ?? ""} onChange={(e) => set({ district: e.target.value || undefined })} className={`${field} mt-1`}>
                <option value="">{t(SEARCH.postcodeAll, lang)}</option>
                {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">{t(SEARCH.area, lang)}
              <select value={f.area ?? ""} onChange={(e) => set({ area: e.target.value || undefined })} className={`${field} mt-1`}>
                <option value="">{t(SEARCH.areaAll, lang)}</option>
                {localities.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">🏷️ {t(SEARCH.searchIn, lang)}
              <select value={f.tab} onChange={(e) => set({ tab: e.target.value })} className={`${field} mt-1`}>
                {TABS.map((x) => <option key={x.key} value={x.key}>{x.key === "all" ? t(SEARCH.allHubs, lang) : tabLabel(x.key)}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">🎯 {t(SEARCH.radius, lang)}
              <select value={f.miles} onChange={(e) => set({ miles: e.target.value })} className={`${field} mt-1`}>
                {["1", "5", "10"].map((m) => <option key={m} value={m}>{fill(t(SEARCH.miles, lang), { n: m })}</option>)}
              </select>
            </label>
            <label className="flex min-h-12 items-center gap-3 text-sm font-semibold sm:mt-6">
              <input type="checkbox" checked={!!f.verified} onChange={(e) => set({ verified: e.target.checked })} className="h-5 w-5" />🛡️ {t(SEARCH.verified, lang)}
            </label>
            <label className="flex min-h-12 items-center gap-3 text-sm font-semibold sm:mt-6">
              <input type="checkbox" checked={!!f.free} onChange={(e) => set({ free: e.target.checked })} className="h-5 w-5" />🆓 {t(SEARCH.free, lang)}
            </label>
          </div>
        </details>
      </form>

      {open && sugg && sugg.groups.length > 0 && (
        <div id="hub-suggest" aria-label={t(SEARCH.suggestions, lang)} className="absolute inset-x-0 top-[7.5rem] z-30 max-h-[60vh] overflow-y-auto rounded-2xl bg-white p-2 text-slate-900 shadow-xl ring-1 ring-slate-200 motion-safe:animate-menu-in dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700">
          {sugg.groups.map((g) => (
            <div key={g.module} className="py-1">
              <p className="px-3 pt-1 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">{BADGE[g.module].icon} {t(BADGE[g.module].label, lang)}</p>
              <ul role="list">
                {g.items.map((h) => (
                  <li key={h.id}>
                    <SuggestLink href={hitHref(h)}>
                      <span className="font-semibold">{h.title}</span>
                      {h.district && <span className="ml-2 rounded bg-slate-100 px-1.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">[{h.district}]</span>}
                    </SuggestLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SuggestLink({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "flex min-h-12 items-center rounded-lg px-3 text-sm hover:bg-slate-100 dark:hover:bg-slate-800";
  return href.startsWith("/") ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>;
}
