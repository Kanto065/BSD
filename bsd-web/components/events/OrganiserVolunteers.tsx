"use client";

import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";

// Organiser side: add volunteer roles, see the roster, and check a volunteer in by typing the code they show.

type Roster = { roles: { id: string; title: string; slots: number; minutes: number; signups: { id: string; name: string; checkedIn: boolean }[] }[] };
const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";
const btn = "press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell";

export default function OrganiserVolunteers({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to manage volunteers">{() => <Desk apiBase={apiBase} eventId={eventId} />}</HubGate>;
}

function Desk({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  const [r, setR] = useState<Roster | null>(null);
  const [f, setF] = useState({ title: "", slots: "5", minutes: "120" });
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => apiCall<Roster>(apiBase, `events/${eventId}/volunteers`).then(setR).catch(() => setMsg("Could not load roles.")), [apiBase, eventId]);
  useEffect(() => { void load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    try {
      await apiCall(apiBase, `events/${eventId}/volunteer-roles`, { body: { title: f.title, slots: Number(f.slots), minutes: Number(f.minutes) } });
      setF({ ...f, title: "" });
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? `${err.message} ${Object.values(err.fieldErrors).join(" ")}` : "Could not add the role.");
    }
  }
  async function checkin(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiCall<{ result: string; who?: { name: string; role: string }; credits?: number }>(apiBase, `events/${eventId}/volunteer-checkin`, { body: { code } }).catch(() => null);
    setMsg(!res ? "Could not check in." : res.result === "checked_in" ? `${res.who!.name} checked in for ${res.who!.role}. ${res.credits} credits added.` : res.result === "already" ? "Already checked in." : res.result === "wrong_event" ? "That code is for another event." : "Code not found.");
    setCode("");
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-heading text-xl font-bold text-navy-shell">Request Event Volunteers</h2>
        <label className="mt-2 block text-sm font-semibold">Role<input className={field} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required minLength={3} maxLength={80} placeholder="Stewards" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="mt-2 block text-sm font-semibold">Places<input className={field} type="number" min={1} max={200} value={f.slots} onChange={(e) => setF({ ...f, slots: e.target.value })} /></label>
          <label className="mt-2 block text-sm font-semibold">Minutes credited<input className={field} type="number" min={15} max={720} value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value })} /></label>
        </div>
        <button type="submit" className={`${btn} mt-3`}>Add role</button>
      </form>
      <form onSubmit={checkin} className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-heading text-xl font-bold text-navy-shell">Check a volunteer in</h2>
        <label className="mt-2 block text-sm font-semibold">Volunteer code<input className={field} value={code} onChange={(e) => setCode(e.target.value)} placeholder="VOL-XXXXXX" required /></label>
        <button type="submit" className={`${btn} mt-3`}>Check in</button>
      </form>
      {msg && <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium text-slate-900">{msg}</p>}
      {r?.roles.map((x) => (
        <section key={x.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-navy-shell">{x.title} ({x.signups.length}/{x.slots}, {x.minutes} min)</h3>
          <ul className="text-sm text-slate-800">{x.signups.map((s) => <li key={s.id}>{s.name} {s.checkedIn ? "(checked in)" : ""}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}
