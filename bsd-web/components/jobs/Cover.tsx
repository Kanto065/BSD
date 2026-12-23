"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import TimeAgo from "@/components/TimeAgo";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { COVER_COPY } from "@/lib/jobs-extras";

// Section 2.9: open community cover for everyone, and the internal swap for registered staff of one workplace.

const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";
const btn = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-top-bar px-5 text-sm font-semibold text-white hover:bg-navy-shell disabled:opacity-60";
const ghost = "press inline-flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-semibold text-navy-shell ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:opacity-60";
const box = "rounded-2xl border border-slate-200 bg-white p-4";
const tag = "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200";
const errText = (e: unknown) => (e instanceof ApiError ? `${e.message} ${Object.values(e.fieldErrors).join(" ")}`.trim() : "Something went wrong. Please try again.");
export const shiftLabel = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

export type Cover = { id: string; title: string; note: string; payPence: number; startsAt: string; createdAt: string; hours: number | null; rightToWork: boolean; postcodeDistrict: string; employer: { name: string; badge: string }; applicants: number };
type CoverState = { saved: string[]; applied: string[]; locked: boolean };

export function CoverBoard({ apiBase, items }: { apiBase: string; items: Cover[] }) {
  const router = useRouter();
  const [state, setState] = useState<CoverState | null>(null);
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const load = useCallback(() => apiCall<CoverState>(apiBase, "jobs/cover/state").then(setState).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);

  async function run(id: string, fn: () => Promise<string | void>) {
    setNote(null);
    try {
      const text = await fn();
      if (text) setNote({ id, text });
      await load();
    } catch (e) {
      setNote({ id, text: e instanceof ApiError && e.status === 401 ? "Please sign in below first." : e instanceof ApiError && e.code === "ukvi_locked" ? COVER_COPY.locked : errText(e) });
    }
  }

  return (
    <ul role="list" className="space-y-3">
      {items.map((c) => {
        const applied = state?.applied.includes(c.id);
        const saved = state?.saved.includes(c.id);
        return (
          <li key={c.id} className={box}>
            <p className="text-sm font-bold text-red-800">{COVER_COPY.urgent}</p>
            <p className="text-sm text-slate-700">Posted <TimeAgo iso={c.createdAt} /> by {c.employer.name} ({c.postcodeDistrict})</p>
            <h3 className="mt-2 font-heading text-lg font-bold text-navy-shell">{c.title}</h3>
            <p className="text-slate-800">{c.note}</p>
            <p className="mt-2 text-slate-900">{shiftLabel(c.startsAt)}{c.hours ? ` (${c.hours} Hours)` : ""}</p>
            <p className="text-slate-900"><span className="font-semibold">£{(c.payPence / 100).toFixed(2)} / Hr</span> (NMW Protected)</p>
            {(c.rightToWork || (c.hours !== null && c.hours <= 20)) && (
              <ul role="list" aria-label="Requirements" className="mt-2 flex flex-wrap gap-1.5">
                {c.rightToWork && <li className={tag}>Right to Work Verified</li>}
                {c.hours !== null && c.hours <= 20 && <li className={tag}>20h Visa Limit Safe</li>}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {state?.locked && !applied
                ? <button type="button" disabled className={btn}><Lock className="size-4" aria-hidden="true" />{COVER_COPY.locked}</button>
                : <button type="button" disabled={applied} className={btn} onClick={() => run(c.id, async () => { await apiCall(apiBase, `jobs/cover/${c.id}/apply`, { method: "POST" }); return "Applied. The employer can see your name."; })}>{applied ? "Applied" : "Apply for Cover"}</button>}
              <button type="button" className={ghost} onClick={() => run(c.id, async () => { const r = await apiCall<{ chatId: string }>(apiBase, `jobs/cover/${c.id}/chat`, { method: "POST" }); router.push(`/jobs/chat/${r.chatId}`); })}>In-App Chat Employer</button>
              <button type="button" aria-pressed={!!saved} className={ghost} onClick={() => run(c.id, async () => { await apiCall(apiBase, `jobs/cover/${c.id}/save`, { method: saved ? "DELETE" : "POST" }); })}>{saved ? "Saved" : "Save"}</button>
            </div>
            {note?.id === c.id && <p role="status" className="mt-2 text-sm font-medium text-slate-900">{note.text}</p>}
          </li>
        );
      })}
      {items.length === 0 && <li className="text-slate-700">No cover requests right now.</li>}
    </ul>
  );
}

// ---- internal swap ----

type Workplace = { id: string; name: string; area: string; owner: boolean; staffCode?: string | null };
type Swap = { id: string; shiftAt: string; shiftText: string; wish: string; createdAt: string; workplace: string; area: string; by: string; mine: boolean; offered: boolean; offers: { chatId: string; name: string }[] };

export function Swaps({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to see your workplace swaps" folded>{() => <SwapDesk apiBase={apiBase} />}</HubGate>;
}

function SwapDesk({ apiBase }: { apiBase: string }) {
  const router = useRouter();
  const [places, setPlaces] = useState<Workplace[] | null>(null);
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [asking, setAsking] = useState("");
  const [code, setCode] = useState("");
  const [f, setF] = useState({ employerId: "", shiftAt: "", shiftText: "", wish: "" });
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    try {
      const [s, w] = await Promise.all([apiCall<{ items: Workplace[] }>(apiBase, "jobs/staff"), apiCall<{ items: Swap[] }>(apiBase, "jobs/swaps")]);
      setPlaces(s.items);
      setSwaps(w.items);
    } catch { setMsg("Could not load your workplaces."); }
  }, [apiBase]);
  useEffect(() => { void load(); }, [load]);

  async function run(fn: () => Promise<string | void>) {
    setMsg("");
    try { setMsg((await fn()) ?? ""); await load(); } catch (e) { setMsg(errText(e)); }
  }
  const post = (path: string, body: object = {}) => apiCall<{ chatId: string }>(apiBase, `jobs/${path}`, { method: "POST", body });

  if (!places) return msg ? <p role="alert" className="text-red-700">{msg}</p> : <div aria-busy="true" className="h-32 rounded-2xl bg-slate-200/60 motion-safe:animate-pulse" />;
  return (
    <div className="space-y-4">
      <ul role="list" className="space-y-3">
        {swaps.map((s) => (
          <li key={s.id} className={box}>
            <p className="text-sm font-bold text-top-bar">INTERNAL SWAP - {s.workplace} Employees Only</p>
            <p className="text-sm text-slate-700">Posted <TimeAgo iso={s.createdAt} /> by {s.mine ? "you" : s.by} ({s.area})</p>
            <p className="mt-2 text-slate-900"><span className="font-semibold">Shift:</span> {shiftLabel(s.shiftAt)}, {s.shiftText}</p>
            <p className="text-slate-900"><span className="font-semibold">Swap wish:</span> {s.wish}</p>
            <p className="mt-1 text-sm text-slate-700">Must be a registered staff member at {s.workplace}.</p>
            {s.mine ? (
              <div className="mt-3 space-y-2">
                {s.offers.map((o) => (
                  <div key={o.chatId} className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-navy-shell">{o.name} offered</span>
                    <button type="button" className={btn} onClick={() => run(async () => { await post(`swaps/${s.id}/accept`, { chatId: o.chatId }); return "Swap accepted. Tell your manager who is working which shift."; })}>Accept</button>
                    <Link href={`/jobs/chat/${o.chatId}`} className={ghost}>Chat</Link>
                  </div>
                ))}
                <button type="button" className={ghost} onClick={() => run(async () => { await post(`swaps/${s.id}/close`); })}>Close request</button>
              </div>
            ) : asking === s.id ? (
              <div role="group" aria-label={COVER_COPY.managerQuestion} className="mt-3 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-300">
                <p className="font-semibold text-amber-950">{COVER_COPY.managerQuestion}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btn} onClick={() => run(async () => { await post(`swaps/${s.id}/offer`, { managerApproved: true }); setAsking(""); return "Offer sent."; })}>{COVER_COPY.managerYes}</button>
                  <button type="button" className={ghost} onClick={() => setAsking("")}>Not yet</button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={s.offered} className={btn} onClick={() => setAsking(s.id)}>{s.offered ? "Swap offered" : "Offer Swap"}</button>
                <button type="button" className={ghost} onClick={() => run(async () => { router.push(`/jobs/chat/${(await post(`swaps/${s.id}/chat`)).chatId}`); })}>Chat via In-App Relay</button>
              </div>
            )}
          </li>
        ))}
        {places.length > 0 && swaps.length === 0 && <li className="text-slate-700">No swap requests at your workplace right now.</li>}
      </ul>

      {places.length > 0 && (
        <form className={`${box} space-y-3`} onSubmit={(e) => { e.preventDefault(); void run(async () => { await post("swaps", { ...f, employerId: f.employerId || places[0]!.id, shiftAt: new Date(f.shiftAt).toISOString() }); setF({ ...f, shiftAt: "", shiftText: "", wish: "" }); return "Swap request posted to your colleagues."; }); }}>
          <h3 className="font-heading text-lg font-bold text-navy-shell">Request a shift swap</h3>
          {places.length > 1 && <label className="block text-sm font-semibold">Workplace<select className={field} value={f.employerId || places[0]!.id} onChange={(e) => setF({ ...f, employerId: e.target.value })}>{places.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.area})</option>)}</select></label>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Your shift starts<input required type="datetime-local" className={field} value={f.shiftAt} onChange={(e) => setF({ ...f, shiftAt: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Shift<input required minLength={3} maxLength={120} placeholder="8:00 AM to 2:00 PM" className={field} value={f.shiftText} onChange={(e) => setF({ ...f, shiftText: e.target.value })} /></label>
          </div>
          <label className="block text-sm font-semibold">Shift you would like instead<input required minLength={5} maxLength={300} className={field} value={f.wish} onChange={(e) => setF({ ...f, wish: e.target.value })} /></label>
          <button type="submit" className={btn}>Post swap request</button>
        </form>
      )}

      {places.filter((p) => p.owner).map((p) => (
        <div key={p.id} className={box}>
          <p className="font-semibold text-navy-shell">Staff code for {p.name}{p.staffCode && <span className="font-mono">: {p.staffCode}</span>}</p>
          <p className="text-sm text-slate-700">Give this code to your staff so they can swap shifts here. A new code stops the old one.</p>
          <button type="button" className={`${ghost} mt-2`} onClick={() => run(async () => { await post("staff/code"); })}>{p.staffCode ? "Create a new code" : "Create staff code"}</button>
        </div>
      ))}

      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void run(async () => { await post("staff/join", { code }); setCode(""); return "You joined your workplace."; }); }}>
        <label className="min-w-0 flex-1 text-sm font-semibold">Staff code from your manager<input required minLength={6} maxLength={20} autoComplete="off" placeholder="STAFF-XXXXXXXX" className={`${field} uppercase`} value={code} onChange={(e) => setCode(e.target.value)} /></label>
        <button type="submit" className={ghost}>Join workplace</button>
      </form>
      {msg && <p role="status" className="text-sm font-medium text-slate-900">{msg}</p>}
    </div>
  );
}

// ---- post a cover request, and who applied ----

type MyCover = { id: string; title: string; status: string; startsAt: string; people: { name: string; student: boolean; shareCodeReady: boolean }[] };

export function CoverPost({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to request cover" folded>{() => <PostForm apiBase={apiBase} />}</HubGate>;
}

function PostForm({ apiBase }: { apiBase: string }) {
  const [f, setF] = useState({ title: "", note: "", pay: "", ageBand: "21_PLUS", startsAt: "", hours: "", rightToWork: true });
  const [msg, setMsg] = useState("");
  const [mine, setMine] = useState<MyCover[]>([]);
  const load = useCallback(() => apiCall<{ items: MyCover[] }>(apiBase, "jobs/cover/mine").then((r) => setMine(r.items)).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);
  async function post(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiCall(apiBase, "jobs/cover", { body: { title: f.title, note: f.note, payPence: Math.round(parseFloat(f.pay) * 100), ageBand: f.ageBand, startsAt: new Date(f.startsAt).toISOString(), ...(f.hours ? { hours: Number(f.hours) } : {}), rightToWork: f.rightToWork } });
      setMsg("Posted. It stays up for 3 days or until you close it.");
      await load();
    } catch (err) { setMsg(errText(err)); }
  }
  const open = mine.filter((c) => c.status === "OPEN");
  return (
    <div className="space-y-3">
      <form onSubmit={post} className={`${box} space-y-3`}>
        <p className="text-sm text-slate-700">You need your business details on the Jobs hub first. <Link href="/jobs/post" className="font-semibold text-top-bar underline">Add them here</Link>.</p>
        <label className="block text-sm font-semibold">What do you need<input className={field} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></label>
        <label className="block text-sm font-semibold">Note<textarea className={field} rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} required minLength={10} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">Pay per hour (pounds)<input className={field} inputMode="decimal" value={f.pay} onChange={(e) => setF({ ...f, pay: e.target.value })} required /></label>
          <label className="text-sm font-semibold">Worker age band<select className={field} value={f.ageBand} onChange={(e) => setF({ ...f, ageBand: e.target.value })}><option value="21_PLUS">21 and over</option><option value="18_20">18 to 20</option><option value="UNDER_18">Under 18</option></select></label>
          <label className="text-sm font-semibold">Starts<input className={field} type="datetime-local" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} required /></label>
          <label className="text-sm font-semibold">Length in hours<input className={field} type="number" min={0.5} max={16} step={0.5} value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></label>
        </div>
        <label className="flex min-h-12 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" checked={f.rightToWork} onChange={(e) => setF({ ...f, rightToWork: e.target.checked })} />Right to Work proof needed</label>
        <button type="submit" className={btn}>Post cover request</button>
        {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
      </form>
      {open.map((c) => (
        <div key={c.id} className={box}>
          <p className="font-semibold text-navy-shell">{c.title}, {shiftLabel(c.startsAt)}</p>
          {c.people.length === 0 && <p className="text-sm text-slate-700">Nobody has applied yet.</p>}
          <ul role="list" className="text-slate-900">{c.people.map((p, i) => <li key={i}>{p.name}{p.student && " (Student)"}{p.shareCodeReady && ", Share Code Ready"}</li>)}</ul>
          <button type="button" className={`${ghost} mt-2`} onClick={() => { void apiCall(apiBase, `jobs/cover/${c.id}/status`, { body: { status: "FILLED" } }).then(load).catch((e) => setMsg(errText(e))); }}>Mark as filled</button>
        </div>
      ))}
    </div>
  );
}
