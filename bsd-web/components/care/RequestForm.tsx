"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import { CARE_CATEGORIES, CONTACT_MODES, DIETARY, HOUSEHOLD_SIZES, REQUEST_BANNER } from "@/lib/care";
import { ALL_DISTRICTS } from "@/lib/search-filters";
import { enqueue, pending, replay, resumeOutbox, takeDone, watchOutbox, type OutboxResult } from "@/lib/outbox";
import { primaryBtn } from "@/components/care/ui";

// The confidential request in four steps. Submits to POST /hadiya/submit. With no signal the answers are kept on the
// device (IndexedDB outbox) and sent by Background Sync as soon as there is signal, even with the page closed, or by
// the page when the browser reports it is online again. The page says so plainly.

type Form = {
  category: string; householdSize: string; dietary: string[]; sector: string; contactMode: string;
  name: string; phone: string; address: string; note: string; consent: boolean;
};
type Done = { ticket: string; statusToken: string };

const EMPTY: Form = { category: "", householdSize: "", dietary: [], sector: "", contactMode: "CHAT_RELAY", name: "", phone: "", address: "", note: "", consent: false };
// Which step holds each field, so an error from the server can take the person back to it.
const STEP_OF: Record<string, number> = { category: 1, householdSize: 2, dietary: 2, sector: 3, contactMode: 3, name: 3, phone: 3, address: 3, note: 3, consent: 4 };
const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-top-bar focus:outline-none focus:ring-2 focus:ring-top-bar/20";
const choice = "flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-slate-300 bg-white p-3 has-[:checked]:border-impact-teal has-[:checked]:bg-teal-50";

export default function RequestForm({ apiBase, initialCategory, initialContact }: { apiBase: string; initialCategory?: string; initialContact?: string }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState<Form>({ ...EMPTY, category: CARE_CATEGORIES.some((c) => c.value === initialCategory) ? initialCategory! : "", contactMode: CONTACT_MODES.some((c) => c.value === initialContact) ? initialContact! : EMPTY.contactMode });
  const [outward = "", digit = ""] = f.sector.toUpperCase().split(" ");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState<null | "saved" | "unsaved">(null);
  const [done, setDone] = useState<Done | null>(null);
  const [general, setGeneral] = useState("");
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  // Shows the server's answer, whether it came just now or from the offline queue (lib/outbox.ts).
  const show = useCallback((r: OutboxResult) => {
    setQueued(null);
    if (r.ok) return setDone({ ticket: String(r.data.ticket), statusToken: String(r.data.statusToken) });
    if (r.draft) setF(r.draft as Form);
    const fe = (r.data.fieldErrors ?? {}) as Record<string, string>;
    setErrors(fe);
    setGeneral(typeof r.data.error === "string" ? r.data.error : "Something went wrong. Please check your answers.");
    setStep(Object.keys(fe).map((k) => STEP_OF[k]).filter(Boolean).sort()[0] ?? 4);
  }, []);

  // Answers queued on an earlier visit, or sent in the background since: show where they are.
  const check = useCallback(async () => {
    const r = await takeDone("care");
    if (r) return show(r);
    const p = await pending("care");
    if (p) {
      setF(p.draft as Form);
      setQueued("saved");
      setStep(4);
    }
  }, [show]);

  useEffect(() => {
    void check();
    void resumeOutbox().then(check);
    return watchOutbox(() => void check());
  }, [check]);

  function next() {
    const e: Record<string, string> = {};
    if (step === 1 && !f.category) e["category"] = "Choose one package.";
    if (step === 2 && !f.householdSize) e["householdSize"] = "Choose your household size.";
    if (step === 3) {
      if (!/^[A-Za-z]{1,2}\d[A-Za-z\d]?( \d)?$/.test(f.sector.trim())) e["sector"] = "Choose your postcode zone.";
      if (f.name.trim().length < 2) e["name"] = "Enter your name.";
      if (!/^\+?[\d\s()-]{7,20}$/.test(f.phone.trim())) e["phone"] = "Enter a phone number we can reach you on.";
      if (f.address.trim().length < 5) e["address"] = "Enter your address so a volunteer can find you.";
    }
    setErrors(e);
    if (Object.keys(e).length === 0) setStep(step + 1);
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setGeneral("");
    if (!f.consent) return setErrors({ consent: "Please agree to the privacy notice to continue." });
    setErrors({});
    setBusy(true);
    const entry = { kind: "care" as const, url: `${apiBase}/hadiya/submit`, body: { json: JSON.stringify({ ...f, note: f.note || undefined }) }, draft: f };
    // Already queued: replace the queued copy rather than risk sending it twice.
    const r = queued === "saved" ? null : await replay(entry);
    if (r) show(r);
    else setQueued((await enqueue(entry)) ? "saved" : "unsaved");
    setBusy(false);
  }

  if (done) {
    return (
      <div role="status" className="rounded-2xl border-2 border-impact-teal bg-white p-5">
        <h2 className="font-heading text-xl font-bold text-teal-800">Request Encrypted &amp; Submitted ({done.ticket})</h2>
        <p className="mt-2 text-slate-800">Your request has been routed safely to our Safeguarding Lead. Save your Reference ID {done.ticket} to track progress anonymously without revealing your identity.</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-700">Reference ID</dt><dd className="mt-1 break-all font-mono text-lg font-bold">{done.ticket}</dd></div>
          <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-700">Your status token</dt><dd className="mt-1 break-all font-mono text-lg font-bold">{done.statusToken}</dd></div>
        </dl>
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">Save this now. The token is shown only once and we cannot show it again. You need both the reference and the token to check progress.</p>
        <button type="button" onClick={() => void navigator.clipboard?.writeText(`${done.ticket} ${done.statusToken}`)} className={`${primaryBtn} mt-4`}>Copy reference and token</button>
        <Link href="/care/status" className="ml-0 mt-3 inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2 sm:ml-4">Check status</Link>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p role="alert" className="mt-1 text-sm font-semibold text-red-800">{errors[k]}</p>;
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <p className="flex items-start gap-2 rounded-xl bg-teal-50 p-3 text-sm text-teal-950"><Shield className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{REQUEST_BANNER}</p>
      <p className="text-sm font-semibold text-slate-700" aria-live="polite">Step {step} of 4</p>
      {general && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800">{general}</p>}
      {queued && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          {queued === "saved"
            ? "Saved on this device, will send when online. Keep this page open or come back to it. Your answers are removed from this device once they are sent."
            : "No connection, and this browser cannot keep a draft. Please keep this page open and press Submit again when you are online."}
        </p>
      )}

      {step === 1 && (
        <fieldset>
          <legend className="font-heading text-lg font-bold text-navy-shell">Select Package Category (Choose 1)</legend>
          <div className="mt-2 space-y-2">
            {CARE_CATEGORIES.map((c) => (
              <label key={c.value} className={choice}>
                <input type="radio" name="category" checked={f.category === c.value} onChange={() => set("category", c.value)} className="mt-1 h-5 w-5" />
                <span><span className="block font-semibold">{c.label}</span><span className="text-sm text-slate-700">{c.line}</span></span>
              </label>
            ))}
          </div>
          {err("category")}
        </fieldset>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <fieldset>
            <legend className="font-heading text-lg font-bold text-navy-shell">Household Size</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {HOUSEHOLD_SIZES.map((h) => (
                <label key={h.value} className={choice}>
                  <input type="radio" name="size" checked={f.householdSize === h.value} onChange={() => set("householdSize", h.value)} className="mt-1 h-5 w-5" />
                  <span className="font-semibold">{h.label}</span>
                </label>
              ))}
            </div>
            {err("householdSize")}
          </fieldset>
          <fieldset>
            <legend className="font-heading text-lg font-bold text-navy-shell">Dietary / Special Note (optional)</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {DIETARY.map((d) => (
                <label key={d.value} className={choice}>
                  <input type="checkbox" checked={f.dietary.includes(d.value)} onChange={(e) => set("dietary", e.target.checked ? [...f.dietary, d.value] : f.dietary.filter((x) => x !== d.value))} className="mt-1 h-5 w-5" />
                  <span className="font-semibold">{d.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-navy-shell">Location Zone &amp; Contact Mode</h2>
          <p className="text-sm text-slate-700">Only the postcode area is shared with volunteers. Your name, phone number and address stay with the Safeguarding Lead.</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">Postcode Zone
              <select value={outward} onChange={(e) => set("sector", [e.target.value, digit].filter(Boolean).join(" "))} className={input}>
                <option value="">Select Postcode Zone</option>
                {ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Next digit (optional)
              <select value={digit} disabled={!outward} onChange={(e) => set("sector", [outward, e.target.value].filter(Boolean).join(" "))} className={input}>
                <option value="">Not sure</option>
                {["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <option key={d} value={d}>{outward ? `${outward} ${d}` : d}</option>)}
              </select>
            </label>
          </div>
          {err("sector")}
          <fieldset>
            <legend className="text-sm font-semibold">Preferred Contact Method</legend>
            <div className="mt-2 space-y-2">
              {CONTACT_MODES.map((m) => (
                <label key={m.value} className={choice}>
                  <input type="radio" name="contact" checked={f.contactMode === m.value} onChange={() => set("contactMode", m.value)} className="mt-1 h-5 w-5" />
                  <span className="font-semibold">{m.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold">Your name
            <input value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" className={input} />
            {err("name")}
          </label>
          <label className="block text-sm font-semibold">Phone number
            <input type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" className={input} />
            {err("phone")}
          </label>
          <label className="block text-sm font-semibold">Address (full address, so a volunteer can find you)
            <textarea value={f.address} onChange={(e) => set("address", e.target.value)} rows={3} autoComplete="street-address" className={`${input} py-2`} />
            {err("address")}
          </label>
          <label className="block text-sm font-semibold">Anything we should know (optional, up to 200 characters)
            <input value={f.note} maxLength={200} onChange={(e) => set("note", e.target.value)} className={input} />
          </label>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-navy-shell">1-Click Discreet Submission</h2>
          <label className={choice}>
            <input type="checkbox" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-1 h-5 w-5" />
            <span className="text-sm">I agree that BayConnect may use my name, phone number and address to arrange this delivery, as set out in the <Link href="/care/privacy" className="font-semibold text-top-bar underline">privacy notice</Link>.</span>
          </label>
          {err("consent")}
          <button type="submit" disabled={busy} className={`${primaryBtn} w-full disabled:opacity-60`}>{busy ? "Sending..." : "Submit Confidential Request"}</button>
        </div>
      )}

      <div className="flex gap-3">
        {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="press min-h-12 rounded-full border-2 border-slate-400 px-6 font-semibold text-slate-800">Back</button>}
        {step < 4 && <button type="button" onClick={next} className={`${primaryBtn} flex-1`}>Next</button>}
      </div>
    </form>
  );
}
