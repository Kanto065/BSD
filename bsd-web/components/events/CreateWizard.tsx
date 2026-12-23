"use client";

import Link from "next/link";
import { useState } from "react";
import { shrinkBanner } from "@/lib/shrink-image";
import HubGate from "@/components/hub/HubGate";
import {
  AMENITIES, CATEGORIES, COPY, LEGAL_TEXT, TICKET_HINT, TICKET_LABEL, WIZARD_STEPS, createEvent, emptyDraft, stepOfField, validateStep,
  type EventDraft, type FieldErrs, type TicketKind,
} from "@/lib/events";

// The 4 step free submission wizard. The browser checks each step, the API checks everything again and its field
// errors are shown on the step that owns the field. The event waits for approval by the BayConnect team.

const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const label = "block text-sm font-semibold text-slate-800";
const btn = "press min-h-12 rounded-full px-6 text-base font-semibold";

function Err({ msg }: { msg?: string }) {
  return msg ? <p role="alert" className="mt-1 text-sm text-red-700">{msg}</p> : null;
}

export default function CreateWizard({ apiBase, idea }: { apiBase: string; /** A community idea to start from. */ idea?: { title: string; description: string } }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in or create an account to host an event">
      {(member) => <Flow apiBase={apiBase} phone={member.phone ?? ""} name={member.name} idea={idea} />}
    </HubGate>
  );
}

function Flow({ apiBase, phone, name, idea }: { apiBase: string; phone: string; name: string; idea?: { title: string; description: string } }) {
  const [d, setD] = useState<EventDraft>(() => ({ ...emptyDraft(), organiserWhatsapp: phone, organiserName: name, ...idea }));
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState(0);
  const [errs, setErrs] = useState<FieldErrs>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const set = <K extends keyof EventDraft>(k: K, v: EventDraft[K]) => setD((p) => ({ ...p, [k]: v }));
  const setTicket = (k: TicketKind, patch: Partial<EventDraft["tickets"][TicketKind]>) => setD((p) => ({ ...p, tickets: { ...p.tickets, [k]: { ...p.tickets[k], ...patch } } }));

  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-green-200 bg-green-50 p-6">
        <h2 className="font-heading text-xl font-bold text-green-900">Event submitted</h2>
        <p className="mt-2 text-green-900">Your event ({done}) is waiting for approval by the BayConnect team. You can follow it on your events dashboard.</p>
        <Link href="/events/manage" className={`${btn} mt-4 inline-flex items-center bg-top-bar text-white`}>My Events Dashboard</Link>
      </div>
    );
  }

  function next() {
    const e = validateStep(step, d);
    setErrs(e);
    if (Object.keys(e).length === 0) setStep(step + 1);
  }

  async function submit() {
    const e = validateStep(3, d);
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setFormError("");
    try {
      const r = await createEvent(apiBase, d, file);
      if (r.ok) return setDone(r.ref);
      setErrs(r.fieldErrors);
      const first = Object.keys(r.fieldErrors)[0];
      setFormError(r.error);
      if (first) setStep(stepOfField(first));
    } catch {
      setFormError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <ol className="mb-6 flex gap-2 text-xs font-semibold" aria-label="Steps">
        {WIZARD_STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={`flex-1 rounded-full px-2 py-2 text-center ${i === step ? "bg-top-bar text-white" : i < step ? "bg-teal-100 text-teal-900" : "bg-slate-200 text-slate-700"}`}>{i + 1}. {s}</li>
        ))}
      </ol>
      <p className="mb-4 text-sm text-slate-700">{COPY.hostFree}</p>

      {step === 0 && (
        <div className="space-y-4">
          <label className={label}>Event title<input className={input} value={d.title} maxLength={120} onChange={(e) => set("title", e.target.value)} /><Err msg={errs.title} /></label>
          <label className={label}>Description<textarea className={`${input} min-h-32 py-2`} value={d.description} maxLength={2000} onChange={(e) => set("description", e.target.value)} /><Err msg={errs.description} /></label>
          <label className={label}>Category
            <select className={input} value={d.category} onChange={(e) => set("category", e.target.value as EventDraft["category"])}>
              <option value="">Choose a category</option>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select><Err msg={errs.category} />
          </label>
          <label className={label}>Organiser name<input className={input} value={d.organiserName} maxLength={100} onChange={(e) => set("organiserName", e.target.value)} /><Err msg={errs.organiserName} /></label>
          <label className={label}>Organiser WhatsApp number<input className={input} inputMode="tel" value={d.organiserWhatsapp} onChange={(e) => set("organiserWhatsapp", e.target.value)} /><Err msg={errs.organiserWhatsapp} /></label>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <label className={label}>Starts<input type="datetime-local" className={input} value={d.startsAt} onChange={(e) => set("startsAt", e.target.value)} /><Err msg={errs.startsAt} /></label>
          <label className={label}>Ends (optional)<input type="datetime-local" className={input} value={d.endsAt} onChange={(e) => set("endsAt", e.target.value)} /><Err msg={errs.endsAt} /></label>
          <label className={label}>Venue name<input className={input} value={d.venueName} maxLength={120} onChange={(e) => set("venueName", e.target.value)} /><Err msg={errs.venueName} /></label>
          <label className={label}>Venue postcode<input className={`${input} uppercase`} value={d.postcode} maxLength={12} onChange={(e) => set("postcode", e.target.value)} /><Err msg={errs.postcode} /></label>
          <label className={label}>Maximum people (capacity)<input className={input} inputMode="numeric" value={d.capacity} onChange={(e) => set("capacity", e.target.value.replace(/\D/g, ""))} /><Err msg={errs.capacity} /></label>
          <fieldset>
            <legend className={label}>Amenities</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {AMENITIES.map((a) => (
                <label key={a.key} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium">
                  <input type="checkbox" className="h-5 w-5" checked={d.amenities[a.key]} onChange={(e) => set("amenities", { ...d.amenities, [a.key]: e.target.checked })} />{a.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-slate-700">{COPY.payNote} Leave places blank to use the whole capacity.</p>
          <Err msg={errs.tickets} />
          {(Object.keys(TICKET_LABEL) as TicketKind[]).map((k) => {
            const t = d.tickets[k];
            const paid = k !== "FREE" && k !== "VOLUNTEER";
            return (
              <div key={k} className="rounded-xl border border-slate-200 bg-white p-4">
                <label className="flex min-h-12 items-center gap-3 font-semibold text-navy-shell">
                  <input type="checkbox" className="h-5 w-5" checked={t.enabled} onChange={(e) => setTicket(k, { enabled: e.target.checked })} />
                  {TICKET_LABEL[k]}
                </label>
                <p className="ml-8 text-sm text-slate-600">({TICKET_HINT[k]})</p>
                {t.enabled && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <label className={label}>Places<input className={input} inputMode="numeric" value={t.quota} onChange={(e) => setTicket(k, { quota: e.target.value.replace(/\D/g, "") })} /><Err msg={errs[`${k}.quota`]} /></label>
                    {paid && <label className={label}>{k === "PASS" ? "Full price (£)" : "Price (£)"}<input className={input} inputMode="decimal" value={t.price} onChange={(e) => setTicket(k, { price: e.target.value })} /><Err msg={errs[`${k}.price`]} /></label>}
                    {k === "PASS" && <label className={label}>Pass discount (%)<input className={input} inputMode="numeric" value={t.discountPercent} onChange={(e) => setTicket(k, { discountPercent: e.target.value.replace(/\D/g, "") })} /><Err msg={errs[`${k}.discountPercent`]} /></label>}
                    {k === "FAMILY" && (
                      <>
                        <label className={label}>Most adults<select className={input} value={t.maxAdults} onChange={(e) => setTicket(k, { maxAdults: e.target.value })}><option>1</option><option>2</option></select></label>
                        <label className={label}>Most children<select className={input} value={t.maxChildren} onChange={(e) => setTicket(k, { maxChildren: e.target.value })}>{[0, 1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <label className={label}>Banner image (optional)
            <input type="file" accept="image/jpeg,image/png,image/webp" className={input} onChange={async (e) => { const f = e.target.files?.[0]; setFile(f ? await shrinkBanner(f) : null); }} />
            <span className="mt-1 block text-xs font-normal text-slate-600">JPEG, PNG or WebP. It is resized and marked for you.</span>
            <Err msg={errs.images} />
          </label>
          <div className="rounded-xl bg-slate-100 p-4 text-sm text-slate-800">
            <p className="font-semibold">{d.title}</p>
            <p>{d.startsAt && new Date(d.startsAt).toLocaleString("en-GB")} | {d.venueName} ({d.postcode.toUpperCase()}) | up to {d.capacity} people</p>
          </div>
          <label className="flex items-start gap-3 text-sm font-medium text-slate-800">
            <input type="checkbox" className="mt-1 h-5 w-5" checked={d.legal} onChange={(e) => set("legal", e.target.checked)} />
            <span>{LEGAL_TEXT}</span>
          </label>
          <Err msg={errs.legal ?? errs.legalAcknowledged} />
        </div>
      )}

      {formError && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{formError}</p>}
      <div className="mt-6 flex gap-3">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className={`${btn} ring-1 ring-slate-300`}>Back</button>}
        {step < 3 ? (
          <button type="button" onClick={next} className={`${btn} bg-top-bar text-white`}>Next</button>
        ) : (
          <button type="button" onClick={submit} disabled={busy} className={`${btn} bg-top-bar text-white disabled:opacity-60`}>{busy ? "Submitting..." : "Submit event for approval"}</button>
        )}
      </div>
    </div>
  );
}
