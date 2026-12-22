"use client";

import { useEffect, useRef, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import ContributionPoints from "@/components/impact/ContributionPoints";
import { useLang } from "@/components/hub/LangProvider";
import { A, btnPrimary, card, field, label } from "@/components/hub/ui";
import { TicketList } from "@/components/events/MyTickets";
import { ApiError } from "@/lib/admin-session";
import { t, type Lang } from "@/lib/i18n";
import { updateProfile, type Member } from "@/lib/member-api";
import { SITES } from "@/lib/site";
import {
  DASH, GROUPS, GROUP_LABEL, TABS, TAB_LABEL, deleteSaved, getImpact, getInbox, getPass, getPostings, getSaved, getSettings, messageHref, postingHref,
  putSettings, savedHref, statusLabel, tabHref, tabKey, type Group, type Settings, type Tab,
} from "@/lib/my-bayconnect";

// My BayConnect 6-tab dashboard (homepage spec section 4). Tabs follow ?tab= so links and the back button work.
// Each tab loads its own data when opened. Wallet buttons are left out: no Apple or Google Wallet pass exists yet.

const sub = "font-heading text-xl font-bold text-navy-shell dark:text-white";
const muted = "text-slate-700 dark:text-slate-300";
const box = `${card} dark:border-slate-700 dark:bg-slate-900`;
const link = "inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2 dark:text-sky-300";

type W = (typeof DASH)["en"];

function useLoad<T>(fn: () => Promise<T>) {
  const [s, set] = useState<{ data?: T; error?: unknown }>({});
  useEffect(() => {
    fn().then((data) => set({ data })).catch((error) => set({ error }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [s, set] as const;
}

const Busy = ({ w }: { w: W }) => <div aria-busy="true" aria-label={w.loading} className="h-40 rounded-2xl bg-slate-200/60 motion-safe:animate-pulse dark:bg-slate-700/60" />;
const Failed = ({ w }: { w: W }) => <p role="alert" className="text-red-700 dark:text-red-300">{w.error}</p>;
const when = (iso: string, lang: Lang) => new Date(iso).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function MyDashboard({ apiBase, initialTab }: { apiBase: string; initialTab: Tab }) {
  const lang = useLang();
  return (
    <HubGate apiBase={apiBase} title={t(DASH, lang).signIn}>
      {(member) => <Tabs apiBase={apiBase} member={member} initialTab={initialTab} />}
    </HubGate>
  );
}

function Tabs({ apiBase, member, initialTab }: { apiBase: string; member: Member; initialTab: Tab }) {
  const lang = useLang();
  const w = t(DASH, lang);
  const labels = t(TAB_LABEL, lang);
  const [tab, setTab] = useState<Tab>(initialTab);
  const refs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  function go(next: Tab, focus = false) {
    setTab(next);
    // Keep the address in step without a server round trip, so a shared link opens the same tab.
    window.history.replaceState(null, "", tabHref(next));
    if (focus) refs.current[next]?.focus();
  }

  return (
    <div>
      <label className="sm:hidden">
        <span className={label}>{w.choose}</span>
        <select value={tab} onChange={(e) => go(e.target.value as Tab)} className={`${field} dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100`}>
          {TABS.map((k) => <option key={k} value={k}>{labels[k]}</option>)}
        </select>
      </label>
      <div role="tablist" aria-label={w.tabsLabel} className="hidden flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-700 sm:flex">
        {TABS.map((k) => (
          <button
            key={k}
            ref={(el) => { refs.current[k] = el; }}
            id={`tab-${k}`}
            role="tab"
            type="button"
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            tabIndex={tab === k ? 0 : -1}
            onClick={() => go(k)}
            onKeyDown={(e) => {
              const next = tabKey(tab, e.key);
              if (next) {
                e.preventDefault();
                go(next, true);
              }
            }}
            className={`press min-h-12 rounded-full px-4 text-sm font-semibold ${tab === k ? "bg-top-bar text-white" : "bg-white text-navy-shell ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-600 dark:hover:bg-slate-800"}`}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      <section id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0} className="mt-6 space-y-6 focus-visible:outline-2">
        <h2 className="sr-only">{labels[tab]}</h2>
        {tab === "overview" && <Overview apiBase={apiBase} member={member} w={w} />}
        {tab === "saved" && <Saved apiBase={apiBase} w={w} lang={lang} />}
        {tab === "posts" && <Posts apiBase={apiBase} w={w} lang={lang} />}
        {tab === "applications" && <Inbox apiBase={apiBase} w={w} lang={lang} />}
        {tab === "settings" && <SettingsTab apiBase={apiBase} member={member} w={w} lang={lang} />}
        {tab === "impact" && <Impact apiBase={apiBase} w={w} lang={lang} />}
      </section>
    </div>
  );
}

// ---- Tab 1 ----

function Overview({ apiBase, member, w }: { apiBase: string; member: Member; w: W }) {
  const [pass] = useLoad(() => getPass(apiBase));
  // 403 (not joined the Pass) and 404 (not claimed) both mean no pass yet.
  const noPass = pass.error instanceof ApiError && (pass.error.status === 403 || pass.error.status === 404);
  return (
    <>
      <div className={box}>
        <p className={sub}>{w.hello(member.name)}</p>
        <p className={`mt-1 ${muted}`}>{w.area}: <span className="font-semibold">{member.postcode}</span></p>
        <ContributionPoints apiBase={apiBase} className={`mt-1 ${muted}`} />
      </div>
      <div className={box}>
        <h3 className={sub}>{w.passTitle}</h3>
        {!pass.data && !pass.error && <div className="mt-3"><Busy w={w} /></div>}
        {!!pass.error && !noPass && <div className="mt-3"><Failed w={w} /></div>}
        {noPass && (
          <>
            <p className={`mt-2 ${muted}`}>{w.passNone}</p>
            <A href={SITES.card.origin} className={`${btnPrimary} mt-3`}>{w.passClaim}</A>
          </>
        )}
        {pass.data && (
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 font-heading text-xl font-bold text-white">{pass.data.initials}</span>
            <div>
              <p className="font-semibold">{pass.data.name} | {pass.data.badge === "STUDENT" ? w.student : w.member}</p>
              <p className={muted}>{w.passMember(pass.data.cardNumber)} | {pass.data.levelLabel} | {pass.data.district}</p>
            </div>
            <A href={`${SITES.card.origin}/pass`} className={btnPrimary}>{w.passOpen}</A>
          </div>
        )}
      </div>
      <div>
        <h3 className={sub}>{w.ticketsTitle}</h3>
        <div className="mt-3"><TicketList apiBase={apiBase} /></div>
      </div>
    </>
  );
}

// ---- Tab 2 ----

function Saved({ apiBase, w, lang }: { apiBase: string; w: W; lang: Lang }) {
  const [s, set] = useLoad(() => getSaved(apiBase));
  const [note, setNote] = useState("");
  if (s.error) return <Failed w={w} />;
  if (!s.data) return <Busy w={w} />;
  const { items, alerts } = s.data;
  // Only rows from /me/saved can be removed here, module saves are removed on their own page.
  const own = new Set(["directory", "events", "resources", "portal", "travel"]);
  async function remove(module: string, refId: string) {
    try {
      await deleteSaved(apiBase, module, refId);
      set({ data: { alerts, items: items.filter((i) => !(i.module === module && i.refId === refId)) } });
      setNote(w.removed);
    } catch {
      setNote(w.error);
    }
  }
  return (
    <>
      <div>
        {items.length ? (
          <ul role="list" className="space-y-2">
            {items.map((i) => (
              <li key={`${i.module}:${i.refId}`} className={`${box} flex flex-wrap items-center justify-between gap-2 py-3`}>
                <A href={savedHref(i)} className="min-h-12 flex-1 py-2 font-semibold text-navy-shell underline-offset-2 hover:underline dark:text-white">
                  {i.title} <span className="text-sm font-normal text-slate-600 dark:text-slate-400">({i.module})</span>
                </A>
                {own.has(i.module) && (
                  <button type="button" onClick={() => void remove(i.module, i.refId)} className="min-h-12 rounded-full px-4 text-sm font-semibold text-red-700 ring-1 ring-red-300 dark:text-red-300">{w.remove}</button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={muted}>{w.savedEmpty}</p>
        )}
        <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm">{note}</p>
      </div>
      <div>
        <h3 className={sub}>{w.alertsTitle}</h3>
        {alerts.length ? (
          <ul role="list" className="mt-3 space-y-2">
            {alerts.map((a) => <li key={a.id} className={box}><p className="text-sm text-slate-600 dark:text-slate-400">{a.sector} | {when(a.createdAt, lang)}</p><p>{a.text}</p></li>)}
          </ul>
        ) : (
          <p className={`mt-2 ${muted}`}>{w.alertsEmpty}</p>
        )}
      </div>
    </>
  );
}

// ---- Tab 3 ----

function Posts({ apiBase, w, lang }: { apiBase: string; w: W; lang: Lang }) {
  const [s] = useLoad(() => getPostings(apiBase));
  if (s.error) return <Failed w={w} />;
  if (!s.data) return <Busy w={w} />;
  if (!s.data.items.length) return <p className={muted}>{w.postsEmpty}</p>;
  const kind = { market: w.postMarket, housing: w.postHousing, ride: w.postRide };
  return (
    <ul role="list" className="space-y-2">
      {s.data.items.map((p) => (
        <li key={`${p.module}:${p.id}`} className={`${box} flex flex-wrap items-center justify-between gap-2`}>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">{kind[p.module]} | {statusLabel(p.status, lang)}</p>
            <p className="font-semibold">{p.title}</p>
          </div>
          <A href={postingHref(p)} className={link}>{w.manage}</A>
        </li>
      ))}
    </ul>
  );
}

// ---- Tab 4 ----

function Inbox({ apiBase, w, lang }: { apiBase: string; w: W; lang: Lang }) {
  const [s] = useLoad(() => getInbox(apiBase));
  if (s.error) return <Failed w={w} />;
  if (!s.data) return <Busy w={w} />;
  const { applications, messages } = s.data;
  return (
    <>
      <div>
        <h3 className={sub}>{w.appsTitle}</h3>
        {applications.length ? (
          <ul role="list" className="mt-3 space-y-2">
            {applications.map((a) => (
              <li key={a.id}>
                <A href={`/jobs/${a.jobId}`} className={`${box} block min-h-12`}>
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">{statusLabel(a.status, lang)} | {when(a.createdAt, lang)}</span>
                  <span className="block font-semibold">{a.title}</span>
                  <span className={`block text-sm ${muted}`}>{a.employer}</span>
                </A>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`mt-2 ${muted}`}>{w.appsEmpty}</p>
        )}
      </div>
      <div>
        <h3 className={sub}>{w.msgsTitle}</h3>
        {messages.length ? (
          <ul role="list" className="mt-3 space-y-2">
            {messages.map((m) => (
              <li key={`${m.module}:${m.id}`} className={`${box} flex flex-wrap items-center justify-between gap-2`}>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    {m.direction === "sent" ? w.sent : w.received} | {statusLabel(m.status, lang)}{m.replied ? ` | ${w.replied}` : ""}
                  </p>
                  <p className="font-semibold">{m.title}</p>
                </div>
                <A href={messageHref(m)} className={link}>{w.open}</A>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`mt-2 ${muted}`}>{w.msgsEmpty}</p>
        )}
      </div>
    </>
  );
}

// ---- Tab 5 ----

function SettingsTab({ apiBase, member, w, lang }: { apiBase: string; member: Member; w: W; lang: Lang }) {
  const groups = t(GROUP_LABEL, lang);
  const [postcode, setPostcode] = useState(member.postcode);
  const [pcNote, setPcNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [s, set] = useLoad(() => getSettings(apiBase));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function savePostcode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await updateProfile(apiBase, { postcode });
      setPostcode(r.user.postcode);
      setPcNote({ ok: true, text: w.saved });
    } catch (err) {
      setPcNote({ ok: false, text: err instanceof ApiError ? err.fieldErrors.postcode ?? err.message : w.error });
    } finally {
      setBusy(false);
    }
  }

  async function toggle(key: keyof Settings, g: Group) {
    if (!s.data) return;
    const cur = s.data[key];
    const next = { ...s.data, [key]: cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g] };
    set({ data: next });
    try {
      set({ data: await putSettings(apiBase, next) });
      setNote(w.saved);
    } catch {
      set({ data: s.data });
      setNote(w.error);
    }
  }

  return (
    <>
      <form onSubmit={savePostcode} className={box}>
        <h3 className={sub}>{w.profileTitle}</h3>
        <label className="mt-3 block max-w-xs">
          <span className={`${label} dark:text-slate-200`}>{w.postcode}</span>
          <input value={postcode} onChange={(e) => setPostcode(e.target.value)} autoComplete="postal-code" className={`${field} uppercase dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100`} />
        </label>
        <button type="submit" disabled={busy} className={`${btnPrimary} mt-3 disabled:opacity-60`}>{busy ? w.saving : w.save}</button>
        {pcNote && <p role={pcNote.ok ? "status" : "alert"} className={`mt-2 text-sm ${pcNote.ok ? "text-teal-800 dark:text-teal-300" : "text-red-700 dark:text-red-300"}`}>{pcNote.text}</p>}
      </form>
      <div className={box}>
        <h3 className={sub}>{w.notifyTitle}</h3>
        <p className={`mt-1 ${muted}`}>{w.notifyNote}</p>
        {!!s.error && <div className="mt-3"><Failed w={w} /></div>}
        {!s.data && !s.error && <div className="mt-3"><Busy w={w} /></div>}
        {s.data && (
          <table className="mt-3 w-full text-left">
            <thead>
              <tr className="text-sm"><th scope="col" className="py-2" /><th scope="col" className="w-20 text-center">{w.email}</th><th scope="col" className="w-20 text-center">{w.push}</th></tr>
            </thead>
            <tbody>
              {GROUPS.map((g) => (
                <tr key={g} className="border-t border-slate-200 dark:border-slate-700">
                  <th scope="row" className="py-2 font-semibold">{groups[g]}</th>
                  {(["notifyEmail", "notifyPush"] as const).map((k) => (
                    <td key={k} className="text-center">
                      <input type="checkbox" checked={s.data![k].includes(g)} onChange={() => void toggle(k, g)} aria-label={`${groups[g]}: ${k === "notifyEmail" ? w.email : w.push}`} className="h-6 w-6 accent-top-bar" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm">{note}</p>
      </div>
      <A href={`${SITES.bsd.origin}/account`} className={link}>{w.accountLink}</A>
    </>
  );
}

// ---- Tab 6 ----

function Impact({ apiBase, w, lang }: { apiBase: string; w: W; lang: Lang }) {
  const [s] = useLoad(() => getImpact(apiBase));
  if (s.error) return <Failed w={w} />;
  if (!s.data) return <Busy w={w} />;
  const d = s.data;
  if (!d.joined) return <div className={box}><p className={muted}>{w.impactJoin}</p><A href="/volunteer" className={`${btnPrimary} mt-3`}>{w.impactOpen}</A></div>;
  return (
    <>
      <div className={box}>
        <p className={muted}>{w.hours}</p>
        <p className="font-heading text-4xl font-bold text-navy-shell dark:text-white">{d.hours.toFixed(1)}h{d.tier ? <span className="ml-2 text-base font-semibold text-teal-800 dark:text-teal-300">{d.tier}</span> : null}</p>
        {d.next && <p className={`mt-1 ${muted}`}>{w.nextTier(d.next.tier, d.next.remainingHours)}</p>}
        <A href="/volunteer/dashboard" className={link}>{w.impactOpen}</A>
      </div>
      <div>
        <h3 className={sub}>{w.refsTitle}</h3>
        {d.references.length ? (
          <ul role="list" className="mt-3 space-y-2">
            {d.references.map((r) => (
              <li key={r.code} className={`${box} flex flex-wrap items-center justify-between gap-2`}>
                <div><p className="font-semibold">{r.tier} | {r.hours}h</p><p className={`text-sm ${muted}`}>{r.code} | {when(r.issuedAt, lang)}</p></div>
                <A href={`/volunteer/letter/${encodeURIComponent(r.code)}`} className={link}>{w.download}</A>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`mt-2 ${muted}`}>{w.refsEmpty}</p>
        )}
      </div>
    </>
  );
}
