"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/lib/admin-session";
import { sendRequest } from "@/lib/portal-api";
import { MENTOR_OPTIONS, PACK_OPTIONS, SUPPORT } from "@/lib/portal";
import { NeedHub, btnGhost, btnPrimary, useMember } from "./useMember";

// Three step wizard for the mentor request and the welcome pack request. Requests are matched by hand by the team.

const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus:border-top-bar focus:outline-none focus:ring-2 focus:ring-top-bar/30";

export default function RequestWizard({ apiBase, kind }: { apiBase: string; kind: "mentor" | "pack" }) {
  const { view, join } = useMember(apiBase);
  const options = kind === "mentor" ? MENTOR_OPTIONS : PACK_OPTIONS;
  const [step, setStep] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [area, setArea] = useState("");
  const [people, setPeople] = useState("1");
  const [arrival, setArrival] = useState("");
  const [language, setLanguage] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  if (done)
    return (
      <div role="status" className="rounded-2xl bg-green-50 p-5 text-green-950 ring-1 ring-green-200">
        <p className="font-semibold">Request received.</p>
        <p className="mt-1 text-sm">A member of the BayConnect team will contact you. {SUPPORT.note}</p>
        <Link href="/portal" className={`${btnPrimary} mt-4`}>Back to the portal</Link>
      </div>
    );

  async function submit() {
    setBusy(true);
    setError(null);
    setFields({});
    const body =
      kind === "mentor"
        ? { help: picked, area, ...(arrival ? { arrivalDate: arrival } : {}), ...(language ? { language } : {}), ...(note ? { note } : {}) }
        : { items: picked, householdSize: Number(people), area, ...(note ? { note } : {}) };
    try {
      await sendRequest(apiBase, kind, body);
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFields(e.fieldErrors);
        if (Object.keys(e.fieldErrors).some((k) => k === "help" || k === "items")) setStep(1);
        else if (Object.keys(e.fieldErrors).length) setStep(2);
      } else setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const toggle = (v: string) => setPicked((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-semibold text-top-bar">Step {step} of 3</p>
      <NeedHub view={view} join={join} what={kind === "mentor" ? "request a mentor" : "claim a welcome pack"} />
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {step === 1 && (
        <fieldset className="mt-3">
          <legend className="font-semibold text-navy-shell">{kind === "mentor" ? "What help would you like?" : "What do you need?"}</legend>
          {options.map((o) => (
            <label key={o.value} className="flex min-h-12 items-center gap-3 py-1">
              <input type="checkbox" checked={picked.includes(o.value)} onChange={() => toggle(o.value)} className="h-6 w-6 accent-teal-700" />
              <span>{o.label}</span>
            </label>
          ))}
          {(fields.help || fields.items) && <p role="alert" className="text-sm text-red-700">{fields.help ?? fields.items}</p>}
        </fieldset>
      )}

      {step === 2 && (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor="w-area" className="font-semibold text-navy-shell">Postcode area (first part only)</label>
            <input id="w-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="SA1" maxLength={10} autoCapitalize="characters" className={field} aria-invalid={!!fields.area} />
            {fields.area && <p role="alert" className="mt-1 text-sm text-red-700">{fields.area}</p>}
          </div>
          {kind === "mentor" ? (
            <>
              <div>
                <label htmlFor="w-arrival" className="font-semibold text-navy-shell">Arrival date (optional)</label>
                <input id="w-arrival" type="date" value={arrival} onChange={(e) => setArrival(e.target.value)} className={field} />
              </div>
              <div>
                <label htmlFor="w-lang" className="font-semibold text-navy-shell">Preferred language (optional)</label>
                <input id="w-lang" value={language} maxLength={40} onChange={(e) => setLanguage(e.target.value)} className={field} />
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="w-people" className="font-semibold text-navy-shell">People in your household</label>
              <input id="w-people" type="number" inputMode="numeric" min={1} max={12} value={people} onChange={(e) => setPeople(e.target.value)} className={field} aria-invalid={!!fields.householdSize} />
              {fields.householdSize && <p role="alert" className="mt-1 text-sm text-red-700">{fields.householdSize}</p>}
            </div>
          )}
          <div>
            <label htmlFor="w-note" className="font-semibold text-navy-shell">Anything else we should know (optional)</label>
            <textarea id="w-note" value={note} maxLength={300} rows={3} onChange={(e) => setNote(e.target.value)} className={field} />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-3 text-slate-800">
          <p className="font-semibold text-navy-shell">Please check your request</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>{picked.map((p) => options.find((o) => o.value === p)?.label).join(", ")}</li>
            <li>Area: {area.toUpperCase()}</li>
            {kind === "pack" && <li>People: {people}</li>}
          </ul>
          <p className="mt-3 text-sm text-slate-700">{SUPPORT.note}</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {step > 1 && <button type="button" className={btnGhost} onClick={() => setStep(step - 1)}>Back</button>}
        {step < 3 ? (
          <button type="button" className={btnPrimary} disabled={step === 1 ? picked.length === 0 : !area.trim()} onClick={() => setStep(step + 1)}>Next</button>
        ) : (
          <button type="button" className={btnPrimary} disabled={busy || view !== "in"} onClick={() => void submit()}>{busy ? "Sending..." : "Send request"}</button>
        )}
      </div>
    </div>
  );
}
