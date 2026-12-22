"use client";

import { useState } from "react";
import { ApiError } from "@/lib/admin-session";
import { sendExtraRequest } from "@/lib/portal-api";
import { ARRIVAL_BUDDY_CARD, HOST_FAMILY_CARD, SUPPORT } from "@/lib/portal";
import { NeedHub, btnPrimary, useMember } from "./useMember";

// Host Family meal and Arrival Buddy micro-cards (Master Document, Student & Newcomer Portal, Section 7). Each is a
// short request that the team matches by hand. Nothing is shared with another member automatically.

const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus:border-top-bar focus:outline-none focus:ring-2 focus:ring-top-bar/30";

function Card({ apiBase, kind, text }: { apiBase: string; kind: "HOST_MEAL" | "ARRIVAL_BUDDY"; text: string }) {
  const { view, join } = useMember(apiBase);
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState("");
  const [month, setMonth] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const id = kind === "HOST_MEAL" ? "host" : "buddy";

  async function submit() {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await sendExtraRequest(apiBase, { kind, area, ...(kind === "ARRIVAL_BUDDY" ? { arrivalMonth: month } : {}), ...(note ? { note } : {}) });
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFields(e.fieldErrors);
      } else setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-slate-900">{text}</p>
      {done ? (
        <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-950 ring-1 ring-green-200">Request received. A member of the BayConnect team will contact you. {SUPPORT.note}</p>
      ) : !open ? (
        <button type="button" className={`${btnPrimary} mt-3`} onClick={() => setOpen(true)}>{kind === "HOST_MEAL" ? "Ask for a family meal" : "Find an arrival buddy"}</button>
      ) : (
        <div className="mt-3 space-y-3">
          <NeedHub view={view} join={join} what={kind === "HOST_MEAL" ? "ask for a family meal" : "find an arrival buddy"} />
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <div>
            <label htmlFor={`${id}-area`} className="font-semibold text-navy-shell">Postcode area (first part only)</label>
            <input id={`${id}-area`} value={area} onChange={(e) => setArea(e.target.value)} placeholder="SA1" maxLength={10} autoCapitalize="characters" className={field} aria-invalid={!!fields.area} />
            {fields.area && <p role="alert" className="mt-1 text-sm text-red-700">{fields.area}</p>}
          </div>
          {kind === "ARRIVAL_BUDDY" && (
            <div>
              <label htmlFor={`${id}-month`} className="font-semibold text-navy-shell">Month you arrived or arrive</label>
              <input id={`${id}-month`} type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={field} aria-invalid={!!fields.arrivalMonth} />
              {fields.arrivalMonth && <p role="alert" className="mt-1 text-sm text-red-700">{fields.arrivalMonth}</p>}
            </div>
          )}
          <div>
            <label htmlFor={`${id}-note`} className="font-semibold text-navy-shell">Anything else we should know (optional)</label>
            <textarea id={`${id}-note`} value={note} maxLength={300} rows={2} onChange={(e) => setNote(e.target.value)} className={field} />
          </div>
          <button type="button" className={btnPrimary} disabled={busy || view !== "in" || !area.trim() || (kind === "ARRIVAL_BUDDY" && !month)} onClick={() => void submit()}>{busy ? "Sending..." : "Send request"}</button>
        </div>
      )}
    </div>
  );
}

export default function ExtraCards({ apiBase }: { apiBase: string }) {
  return (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      <Card apiBase={apiBase} kind="HOST_MEAL" text={HOST_FAMILY_CARD} />
      <Card apiBase={apiBase} kind="ARRIVAL_BUDDY" text={ARRIVAL_BUDDY_CARD} />
    </div>
  );
}
