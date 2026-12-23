"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import ScannerCamera, { type CameraProblem } from "@/components/card/ScannerCamera";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { isVolunteerCode } from "@/lib/events";
import { Qr } from "@/components/events/TicketView";

// Organiser side: add volunteer roles, see the roster, and check a volunteer in by scanning the QR they show (Events to
// Impact, MOD-008 to MOD-011: the check-in credits their hours) or by typing the code under it.

type Roster = { roles: { id: string; title: string; slots: number; minutes: number; signups: { id: string; name: string; checkedIn: boolean }[] }[] };
const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";
const btn = "press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell";


export default function OrganiserVolunteers({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to manage volunteers">{() => <Desk apiBase={apiBase} eventId={eventId} />}</HubGate>;
}

/** The QR volunteers scan at the event. It changes every 30 seconds, so a photo of it does not work later. */
function VolunteerQr({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  const [on, setOn] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    let stop = false;
    const tick = () => apiCall<{ token: string; expiresInSeconds: number }>(apiBase, `events/${eventId}/volunteer-qr`)
      .then((r) => { if (stop) return; setToken(r.token); setError(""); timer = setTimeout(tick, Math.max(2, r.expiresInSeconds) * 1000); })
      .catch((e) => { if (stop) return; setToken(""); setError(e instanceof ApiError ? e.message : "No connection. Trying again."); timer = setTimeout(tick, 8000); });
    void tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [on, apiBase, eventId]);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="font-heading text-xl font-bold text-navy-shell">Let volunteers check themselves in</h2>
      <p className="mt-1 text-sm text-slate-700">Show this screen at the volunteer desk. Volunteers scan it from their BayConnect account.</p>
      <button type="button" onClick={() => setOn(!on)} className={`${btn} mt-3`}>{on ? "Hide QR" : "Show volunteer QR"}</button>
      {on && token && <Qr text={token} label="Volunteer check-in QR" className="mt-3" />}
      {on && error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  );
}

function Desk({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  const [r, setR] = useState<Roster | null>(null);
  const [f, setF] = useState({ title: "", slots: "5", minutes: "120" });
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [scan, setScan] = useState(false);
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const busy = useRef(false);
  const last = useRef({ text: "", at: 0 });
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
  async function checkin(value: string) {
    if (busy.current) return;
    busy.current = true;
    const res = await apiCall<{ result: string; who?: { name: string; role: string }; credits?: number }>(apiBase, `events/${eventId}/volunteer-checkin`, { body: { code: value.trim() } }).catch(() => null);
    busy.current = false;
    setMsg(!res ? "Could not check in." : res.result === "checked_in" ? `${res.who!.name} checked in for ${res.who!.role}. ${res.credits} credits added.` : res.result === "already" ? "Already checked in." : res.result === "wrong_event" ? "That code is for another event." : "Code not found.");
    setCode("");
    await load();
  }
  // The camera reads about six frames a second, so the same QR is ignored for 3 seconds after a read.
  function onRead(text: string) {
    const now = Date.now();
    if (!isVolunteerCode(text) || (last.current.text === text && now - last.current.at < 3000)) return;
    last.current = { text, at: now };
    try { navigator.vibrate?.(60); } catch { /* no vibration */ }
    void checkin(text);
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
      <form onSubmit={(e) => { e.preventDefault(); void checkin(code); }} className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-heading text-xl font-bold text-navy-shell">Check a volunteer in</h2>
        {!scan && <button type="button" onClick={() => { setProblem(null); setScan(true); }} className={`${btn} mt-2 w-full`}>Scan volunteer QR</button>}
        {scan && !problem && (
          <div className="mt-2">
            <ScannerCamera paused={false} onRead={onRead} onProblem={setProblem} />
            <button type="button" onClick={() => setScan(false)} className="press mt-2 min-h-12 w-full rounded-full font-semibold text-slate-800 ring-1 ring-slate-300">Stop camera</button>
          </div>
        )}
        {scan && problem && <p role="alert" className="mt-2 text-sm text-amber-800">{problem === "denied" ? "Camera access was refused. Allow it in your browser or type the code." : "No camera found. Type the code instead."}</p>}
        <label className="mt-2 block text-sm font-semibold">Volunteer code<input className={field} value={code} onChange={(e) => setCode(e.target.value)} placeholder="VOL-XXXXXX" required /></label>
        <button type="submit" className={`${btn} mt-3`}>Check in</button>
      </form>
      <VolunteerQr apiBase={apiBase} eventId={eventId} />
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
