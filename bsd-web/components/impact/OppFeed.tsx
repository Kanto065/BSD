"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/admin-session";
import SpeechButton from "@/components/voice/SpeechButton";
import { card, field, label } from "@/components/hub/ui";
import { putSaved } from "@/lib/my-bayconnect";
import { ROLE_CHIPS, creditLabel, impact, type Opp } from "@/lib/impact";

// Opportunities feed with search and filters. Search is a plain text match on the server, no AI.

export default function OppFeed({ apiBase }: { apiBase: string }) {
  const [q, setQ] = useState("");
  const [zone, setZone] = useState("");
  const [role, setRole] = useState("");
  const [commitment, setCommitment] = useState("");
  const micro = commitment === "micro";
  const [buddy, setBuddy] = useState(false);
  const [items, setItems] = useState<Opp[] | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (/^SA\d{1,2}$/i.test(zone)) p.set("zone", zone.toUpperCase());
    if (role) p.set("role", role);
    if (micro) p.set("micro", "true");
    if (buddy) p.set("buddy", "true");
    const t = setTimeout(() => impact.opps(apiBase, p.size ? `?${p}` : "").then((r) => { setItems(r.items); setError(""); }).catch(() => setError("Could not load tasks right now.")), 250);
    return () => clearTimeout(t);
  }, [apiBase, q, zone, role, micro, buddy]);

  const shown = items?.filter((o) => commitment !== "hour" || o.creditMinutes >= 60);
  const save = (o: Opp) =>
    putSaved(apiBase, { module: "volunteer", refId: o.id, title: o.title, href: "/volunteer#tasks" })
      .then(() => setMsg((m) => ({ ...m, [o.id]: "Saved to your dashboard." })))
      .catch(() => setMsg((m) => ({ ...m, [o.id]: "Sign in on your dashboard to save tasks." })));

  async function accept(id: string, care: boolean) {
    try {
      await impact.accept(apiBase, id);
      setMsg((m) => ({ ...m, [id]: care ? "Task accepted. Your blind ticket opens in Care Deliveries once the team assigns it to you." : "Task accepted. Scan the QR code at the location to start." }));
    } catch (e) {
      const needs = e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 409);
      setMsg((m) => ({ ...m, [id]: e instanceof ApiError ? e.message + (needs ? " Open your dashboard to sign in or join." : "") : "Could not accept." }));
    }
  }

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label className={label} htmlFor="of-q">Search tasks</label>
          <input id="of-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food delivery, event support, graphic design, proofreading, SA1 zone..." className={field} />
          <div className="mt-2 empty:hidden"><SpeechButton onText={setQ} label="Speak" /></div>
        </div>
        <div><label className={label} htmlFor="of-z">Zone (SA1-SA34)</label><input id="of-z" value={zone} maxLength={5} onChange={(e) => setZone(e.target.value.toUpperCase())} className={field} placeholder="SA1" /></div>
        <div><label className={label} htmlFor="of-r">Role Type</label><select id="of-r" value={role} onChange={(e) => setRole(e.target.value)} className={field}><option value="">All roles</option>{ROLE_CHIPS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
        <div><label className={label} htmlFor="of-c">Commitment</label><select id="of-c" value={commitment} onChange={(e) => setCommitment(e.target.value)} className={field}><option value="">Any length</option><option value="micro">30-Min Micro Tasks</option><option value="hour">One hour or more</option></select></div>
        <label className="flex min-h-12 items-center gap-3 self-end font-semibold text-slate-900 sm:col-span-3"><input type="checkbox" className="h-6 w-6 accent-top-bar" checked={buddy} onChange={(e) => setBuddy(e.target.checked)} /> Buddy Volunteering (Bring a Friend)</label>
      </form>
      <div aria-live="polite" className="mt-5">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {!items && !error && <div aria-busy="true" className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />}
        {shown?.length === 0 && (q.trim() || /^SA\d{1,2}$/i.test(zone) || role || commitment || buddy) && <p className="text-slate-700">No open tasks match yet.</p>}
        <ul role="list" className="space-y-3">
          {shown?.map((o) => (
            <li key={o.id} className={card}>
              <h3 className="font-heading text-lg font-bold text-navy-shell">{o.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{o.organisation} · {o.zone} · {creditLabel(o.creditMinutes)}</p>
              <details className="mt-1">
                <summary className="press flex min-h-12 cursor-pointer items-center font-semibold text-top-bar underline">View Task</summary>
                <p className="text-slate-800">{o.task}</p>
                {o.requirements && <p className="mt-1 text-slate-800">Requirements: {o.requirements}</p>}
                {!o.fieldTask && <p className="mt-1 text-sm font-semibold text-slate-800">UKVI Visa Safe</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void accept(o.id, o.role === "care")} className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">{o.role === "care" ? "Accept Task & View Blind Ticket" : "Accept Task"}</button>
                  <button type="button" onClick={() => void save(o)} className="press inline-flex min-h-12 items-center rounded-full px-5 font-semibold text-top-bar ring-2 ring-top-bar">Save Task</button>
                </div>
                {msg[o.id] && <p role="status" className="mt-2 text-sm font-semibold text-slate-900">{msg[o.id]} <Link href="/volunteer/dashboard" className="press inline-flex min-h-12 items-center text-top-bar underline">Dashboard</Link>{o.role === "care" && <> <Link href="/care/volunteer-jobs" className="press ml-3 inline-flex min-h-12 items-center text-top-bar underline">Care Deliveries</Link></>}</p>}
              </details>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
