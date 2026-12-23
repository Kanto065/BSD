"use client";

import { useState } from "react";
import { STAGE_LABELS, normaliseTicket } from "@/lib/care";
import { primaryBtn } from "@/components/care/ui";

// Ticket and one-time token in, one of three coarse stages out. Nothing personal is ever returned by the API.

const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-top-bar focus:outline-none focus:ring-2 focus:ring-top-bar/20";
const DOT = ["bg-amber-400", "bg-sky-500", "bg-green-600"];

export default function StatusChecker({ apiBase }: { apiBase: string }) {
  const [ticket, setTicket] = useState("");
  const [token, setToken] = useState("");
  const [stage, setStage] = useState<number | null>(null);
  const [zone, setZone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStage(null);
    const t = normaliseTicket(ticket);
    if (!t || token.trim().length < 10) return setError("Enter your reference (for example #HD-104) and the full token you were given.");
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/hadiya/status?ticket=${encodeURIComponent(t)}&token=${encodeURIComponent(token.trim())}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) { setStage(data.stage); setZone(data.zone ?? ""); }
      else setError(data.error ?? "We could not check that right now. Please try again.");
    } catch {
      setError("We could not reach the service. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={check} noValidate className="space-y-4">
      <label className="block text-sm font-semibold">Reference ID
        <input value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="#HD-104" autoComplete="off" className={input} />
      </label>
      <label className="block text-sm font-semibold">Status token
        <input value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" className={`${input} font-mono`} />
      </label>
      <button type="submit" disabled={busy} className={`${primaryBtn} w-full disabled:opacity-60 sm:w-auto`}>{busy ? "Checking..." : "Check Request Status"}</button>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
      {stage !== null && (
        <ol role="status" className="grid gap-2 sm:grid-cols-3">
          {STAGE_LABELS.map((l, i) => (
            <li key={l} aria-current={i + 1 === stage ? "step" : undefined} className={`rounded-xl border-2 p-3 ${i + 1 === stage ? "border-impact-teal bg-teal-50" : "border-slate-200 bg-white text-slate-600"}`}>
              <span className={`mr-2 inline-block h-3 w-3 rounded-full align-middle ${i + 1 <= stage ? DOT[i] : "bg-slate-300"}`} aria-hidden="true" />
              <span className="font-semibold">{l}</span>
              {i + 1 === stage && <span className="ml-1 text-sm">(now)</span>}
              {stage === 3 && i === 2 && zone && <span className="mt-1 block text-sm">{normaliseTicket(ticket)} is with a volunteer in {zone} Zone. They see this ticket, never your name.</span>}
            </li>
          ))}
        </ol>
      )}
    </form>
  );
}
