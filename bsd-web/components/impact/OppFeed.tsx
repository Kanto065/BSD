"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/admin-session";
import { card, field, label } from "@/components/hub/ui";
import { ROLE_CHIPS, creditLabel, impact, type Opp } from "@/lib/impact";

// Opportunities feed with search and filters. Search is a plain text match on the server, no AI.

export default function OppFeed({ apiBase }: { apiBase: string }) {
  const [q, setQ] = useState("");
  const [zone, setZone] = useState("");
  const [role, setRole] = useState("");
  const [micro, setMicro] = useState(false);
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

  async function accept(id: string) {
    try {
      await impact.accept(apiBase, id);
      setMsg((m) => ({ ...m, [id]: "Task accepted. Scan the QR code at the location to start." }));
    } catch (e) {
      const needs = e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 409);
      setMsg((m) => ({ ...m, [id]: e instanceof ApiError ? e.message + (needs ? " Open your dashboard to sign in or join." : "") : "Could not accept." }));
    }
  }

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label className={label} htmlFor="of-q">Search tasks</label>
          <input id="of-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food delivery, event support, graphic design, proofreading, SA1 zone..." className={field} />
        </div>
        <div><label className={label} htmlFor="of-z">Zone (SA1-SA34)</label><input id="of-z" value={zone} maxLength={5} onChange={(e) => setZone(e.target.value.toUpperCase())} className={field} placeholder="SA1" /></div>
        <label className="flex min-h-12 items-center gap-3 self-end font-semibold text-slate-900"><input type="checkbox" className="h-6 w-6 accent-top-bar" checked={buddy} onChange={(e) => setBuddy(e.target.checked)} /> 👥 Buddy Volunteering (Bring a Friend)</label>
        <label className="flex min-h-12 items-center gap-3 self-end font-semibold text-slate-900"><input type="checkbox" className="h-6 w-6 accent-top-bar" checked={micro} onChange={(e) => setMicro(e.target.checked)} /> ⏱️ 30-Min Micro Tasks</label>
      </form>
      <ul role="list" aria-label="Role type" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {ROLE_CHIPS.map((c) => (
          <li key={c.value} className="shrink-0"><button type="button" aria-pressed={role === c.value} onClick={() => setRole(role === c.value ? "" : c.value)} className={`press min-h-12 rounded-full px-4 text-sm font-semibold ${role === c.value ? "bg-top-bar text-white" : "bg-slate-200 text-slate-900"}`}>{c.label}</button></li>
        ))}
      </ul>
      <div aria-live="polite" className="mt-5">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {!items && !error && <div aria-busy="true" className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />}
        {items && items.length === 0 && <p className={`${card} text-slate-700`}>No open tasks match yet. New tasks are added by the BayConnect team.</p>}
        <ul role="list" className="space-y-3">
          {items?.map((o) => (
            <li key={o.id} className={card}>
              <h3 className="font-heading text-lg font-bold text-navy-shell">{o.title} <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900 align-middle">🟢 {creditLabel(o.creditMinutes)}</span> {!o.fieldTask && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-900 align-middle">🛡️ UKVI Visa Safe</span>}</h3>
              <p className="mt-1 text-slate-800">Organisation: {o.organisation} | Location: {o.zone} Zone</p>
              <p className="mt-1 text-slate-800">Task: {o.task}</p>
              {o.requirements && <p className="mt-1 text-slate-800">Requirements: {o.requirements}</p>}
              <button type="button" onClick={() => void accept(o.id)} className="press mt-3 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">⚡ Accept Task</button>
              {msg[o.id] && <p role="status" className="mt-2 text-sm font-semibold text-slate-900">{msg[o.id]} <Link href="/volunteer/dashboard" className="text-top-bar underline">Dashboard</Link></p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
