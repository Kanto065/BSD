"use client";

import { useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { LOCKED_LABEL } from "@/lib/jobs-api";

// 1-tap apply, save and WhatsApp for one vacancy. The lock is decided by the API; this only shows it.

const btn = "press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold disabled:opacity-60";
type State = { saved: boolean; applied: boolean; locked: boolean };

function Inner({ apiBase, jobId }: { apiBase: string; jobId: string }) {
  const [s, setS] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [wa, setWa] = useState<string | null>(null);

  useEffect(() => {
    apiCall<State>(apiBase, `jobs/${jobId}/state`).then(setS).catch(() => setS({ saved: false, applied: false, locked: false }));
  }, [apiBase, jobId]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMsg(null);
    try { await fn(); } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.code === "ukvi_locked") setS((x) => (x ? { ...x, locked: true } : x));
      else setMsg(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }
  const apply = () => run(async () => { await apiCall(apiBase, `jobs/${jobId}/apply`, { method: "POST", body: {} }); setS((x) => x && { ...x, applied: true }); });
  const save = () => run(async () => {
    const on = !s?.saved;
    await apiCall(apiBase, `jobs/${jobId}/save`, { method: on ? "POST" : "DELETE" });
    setS((x) => x && { ...x, saved: on });
  });
  const whatsapp = () => run(async () => {
    const r = await apiCall<{ whatsapp: string }>(apiBase, `jobs/${jobId}/contact`);
    setWa(r.whatsapp);
    const digits = r.whatsapp.replace(/\D/g, "").replace(/^0/, "44");
    window.open(`https://wa.me/${digits}`, "_blank", "noopener");
  });

  if (!s) return <div aria-busy="true" className="h-12 w-48 animate-pulse rounded-full bg-slate-200" />;
  return (
    <div aria-live="polite">
      <div className="flex flex-wrap gap-3">
        {s.applied ? (
          <span className={`${btn} bg-emerald-100 text-emerald-900`}>Applied</span>
        ) : s.locked ? (
          <button type="button" disabled className={`${btn} bg-slate-300 text-slate-800`}>{LOCKED_LABEL}</button>
        ) : (
          <button type="button" onClick={apply} disabled={busy} className={`${btn} bg-top-bar text-white hover:bg-navy-shell`}>1-Tap Profile Apply</button>
        )}
        <button type="button" onClick={whatsapp} disabled={busy} className={`${btn} border border-slate-300 bg-white text-slate-900`}>WhatsApp Employer</button>
        <button type="button" onClick={save} disabled={busy} aria-pressed={s.saved} className={`${btn} border border-slate-300 bg-white text-slate-900`}>{s.saved ? "Saved" : "Save"}</button>
      </div>
      {s.locked && !s.applied && <p role="status" className="mt-2 text-sm font-semibold text-amber-900">{LOCKED_LABEL}. You have logged 19.5 hours or more this term-time week.</p>}
      {!s.applied && !s.locked && <p className="mt-2 text-xs text-slate-600">Applying shares your name, email, phone and postcode area with the employer.</p>}
      {wa && <p className="mt-2 text-sm text-slate-700">Employer WhatsApp: {wa}</p>}
      {msg && <p role="alert" className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}

export default function JobActions({ apiBase, jobId }: { apiBase: string; jobId: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to apply">{() => <Inner apiBase={apiBase} jobId={jobId} />}</HubGate>;
}
