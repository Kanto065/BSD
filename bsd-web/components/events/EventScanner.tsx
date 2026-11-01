"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import ScannerCamera, { type CameraProblem } from "@/components/card/ScannerCamera";
import { ApiError } from "@/lib/admin-session";
import { SCAN_TEXT, TICKET_LABEL, getAttendance, parseScan, scanTicket, type Attendance, type ScanResult } from "@/lib/events";

// Organiser scanner and attendance (web, no app). Camera or typed code. One scan checks the ticket in. Red and amber
// results clear themselves, a green result waits for the organiser to tap Next.

const tone = { ok: "bg-green-600", warn: "bg-amber-600", bad: "bg-red-700" } as const;

export default function EventScanner({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to check guests in">
      {() => <Desk apiBase={apiBase} eventId={eventId} />}
    </HubGate>
  );
}

function Desk({ apiBase, eventId }: { apiBase: string; eventId: string }) {
  const [att, setAtt] = useState<Attendance | null>(null);
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState<"camera" | "code">("camera");
  const [cameraOn, setCameraOn] = useState(false);
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const last = useRef({ text: "", at: 0 });

  const load = useCallback(() => getAttendance(apiBase, eventId).then(setAtt).catch((e) => e instanceof ApiError && e.status === 404 && setMissing(true)), [apiBase, eventId]);
  useEffect(() => void load(), [load]);

  useEffect(() => {
    if (!result || result.result === "checked_in") return;
    const t = setTimeout(() => setResult(null), 4000);
    return () => clearTimeout(t);
  }, [result]);

  async function check(text: string) {
    const parsed = parseScan(text);
    const now = Date.now();
    if (busy || result) return;
    if (!parsed) {
      if (tab === "code") setError("That does not look like a ticket code.");
      return;
    }
    if (last.current.text === text && now - last.current.at < 3000) return;
    last.current = { text, at: now };
    setBusy(true);
    setError("");
    try {
      const r = await scanTicket(apiBase, eventId, parsed);
      setResult(r);
      try { navigator.vibrate?.(r.result === "checked_in" ? [60, 40, 60] : [250]); } catch { /* no vibration */ }
      if (r.result === "checked_in") void load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (missing) return <p className="text-slate-700">This event was not found in your events.</p>;
  if (!att) return <div aria-busy="true" className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />;
  const info = result ? SCAN_TEXT[result.result] : null;
  const tabBtn = (on: boolean) => `min-h-12 flex-1 rounded-full px-4 text-sm font-semibold ${on ? "bg-navy-shell text-white" : "ring-1 ring-slate-300"}`;
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-3 gap-2 text-center" aria-label="Attendance">
        <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200"><dt className="text-xs text-slate-600">Tickets</dt><dd className="text-2xl font-bold">{att.counts.tickets}</dd></div>
        <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200"><dt className="text-xs text-slate-600">Checked in</dt><dd className="text-2xl font-bold">{att.counts.checkedIn}</dd></div>
        <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200"><dt className="text-xs text-slate-600">People in</dt><dd className="text-2xl font-bold">{att.counts.checkedInSeats} / {att.counts.seats}</dd></div>
      </dl>

      <div role="tablist" className="flex gap-2">
        <button role="tab" aria-selected={tab === "camera"} className={tabBtn(tab === "camera")} onClick={() => setTab("camera")}>Live camera</button>
        <button role="tab" aria-selected={tab === "code"} className={tabBtn(tab === "code")} onClick={() => setTab("code")}>Type code</button>
      </div>

      {tab === "camera" && !problem && (cameraOn ? (
        <ScannerCamera paused={busy || result !== null} onRead={(t) => void check(t)} onProblem={setProblem} />
      ) : (
        <button type="button" onClick={() => setCameraOn(true)} className="press min-h-12 w-full rounded-full bg-top-bar px-6 font-semibold text-white">Start camera</button>
      ))}
      {tab === "camera" && problem && <p role="alert" className="text-sm text-amber-800">{problem === "denied" ? "Camera access was refused. Allow it in your browser or type the code." : "No camera found. Type the code instead."}</p>}

      {tab === "code" && (
        <form onSubmit={(e) => { e.preventDefault(); void check(code); }} className="space-y-3">
          <label className="block text-sm font-semibold text-slate-800">Ticket code
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="EV-7K3QXP" className="mt-1 min-h-14 w-full rounded-xl border border-slate-300 px-4 text-center font-mono text-2xl tracking-wider" />
          </label>
          <button type="submit" disabled={busy} className="press min-h-12 w-full rounded-full bg-top-bar font-semibold text-white disabled:opacity-60">{busy ? "Checking..." : "Check in"}</button>
        </form>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

      {result && info && (
        <div role="alert" className={`${tone[info.tone]} rounded-2xl p-5 text-white`}>
          <p className="text-xl font-bold">{info.text}</p>
          {"attendee" in result && (
            <p className="mt-1">{result.attendee.name} | {TICKET_LABEL[result.attendee.kind]} | {result.attendee.adults} adult{result.attendee.adults === 1 ? "" : "s"}{result.attendee.children ? `, ${result.attendee.children} children` : ""}</p>
          )}
          <button type="button" onClick={() => { setResult(null); setCode(""); }} className="press mt-3 min-h-12 rounded-full bg-white px-6 font-semibold text-slate-900">Next</button>
        </div>
      )}

      <section aria-labelledby="who">
        <h2 id="who" className="font-heading text-lg font-bold text-navy-shell">Guest list</h2>
        <ul role="list" className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {att.tickets.length === 0 && <li className="p-4 text-slate-700">No tickets booked yet.</li>}
          {att.tickets.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span><span className="font-semibold">{t.name}</span> | {TICKET_LABEL[t.kind]} | {t.adults + t.children} {t.adults + t.children === 1 ? "person" : "people"} | <span className="font-mono">{t.code}</span></span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${t.status === "CHECKED_IN" ? "bg-green-100 text-green-900" : "bg-slate-100 text-slate-800"}`}>{t.status === "CHECKED_IN" ? "Checked in" : "Not yet"}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
