"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { CATEGORY_LABEL, TRACK_LABEL, pounds, type NmwRate, type Track } from "@/lib/jobs-api";

// Free 3-step posting wizard. The server rejects pay below the National Minimum Wage using the rates the team edits;
// the minimum shown here is only a hint read from the same table.

const field = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const cta = "press inline-flex min-h-12 items-center justify-center rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-60";
const ghost = "press inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 bg-white px-6 text-base font-semibold text-slate-900";
const STEPS = ["Your business", "Role and pay", "Shift and review"];

function Wizard({ apiBase }: { apiBase: string }) {
  const [step, setStep] = useState(1);
  const [rates, setRates] = useState<NmwRate[]>([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [top, setTop] = useState<string | null>(null);
  const [done, setDone] = useState<{ visaSafe: boolean } | null>(null);
  const [f, setF] = useState({
    businessName: "", whatsapp: "", postcode: "", title: "", track: "STUDENT_PART_TIME" as Track, category: "retail-dining", ageBand: "21_PLUS", pay: "",
    hours: "", shiftText: "", description: "", jobPostcode: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  useEffect(() => {
    apiCall<{ rates: NmwRate[] }>(apiBase, "jobs/nmw").then((r) => setRates(r.rates)).catch(() => undefined);
    apiCall<{ profile: { businessName: string; whatsapp: string; postcode: string } | null }>(apiBase, "jobs/employer")
      .then((r) => r.profile && setF((x) => ({ ...x, businessName: r.profile!.businessName, whatsapp: r.profile!.whatsapp, postcode: r.profile!.postcode, jobPostcode: r.profile!.postcode })))
      .catch(() => undefined);
  }, [apiBase]);

  const min = rates.find((r) => r.band === f.ageBand)?.pence;
  const fail = (e: unknown) => {
    if (e instanceof ApiError) { setErrors(e.fieldErrors); setTop(e.message); } else setTop("Something went wrong. Please try again.");
  };

  async function next() {
    setErrors({});
    setTop(null);
    if (step === 1) {
      setBusy(true);
      try {
        await apiCall(apiBase, "jobs/employer", { method: "PUT", body: { businessName: f.businessName, whatsapp: f.whatsapp, postcode: f.postcode } });
        setF((x) => ({ ...x, jobPostcode: x.jobPostcode || x.postcode }));
        setStep(2);
      } catch (e) { fail(e); } finally { setBusy(false); }
    } else if (step === 2) {
      const pay = Math.round(parseFloat(f.pay) * 100);
      if (!f.title.trim() || !(pay > 0) || !(parseFloat(f.hours) > 0)) return setErrors({ title: f.title.trim() ? "" : "Enter a job title.", pay: pay > 0 ? "" : "Enter the pay per hour.", hours: parseFloat(f.hours) > 0 ? "" : "Enter the hours per week." });
      if (min !== undefined && pay < min) return setErrors({ pay: `Pay is below the National Minimum Wage for this age band (${pounds(min)} per hour).` });
      setStep(3);
    }
  }

  async function submit() {
    setBusy(true);
    setErrors({});
    setTop(null);
    try {
      const r = await apiCall<{ visaSafe: boolean }>(apiBase, "jobs/employer/jobs", {
        method: "POST",
        body: {
          title: f.title, description: f.description, track: f.track, category: f.category, payPence: Math.round(parseFloat(f.pay) * 100), ageBand: f.ageBand,
          hoursPerWeek: parseFloat(f.hours), shiftText: f.shiftText, postcode: f.jobPostcode,
        },
      });
      setDone(r);
    } catch (e) {
      fail(e);
      if (e instanceof ApiError && (e.fieldErrors.payPence || e.code === "below_minimum_wage")) setStep(2);
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <h2 className="font-heading text-xl font-bold text-navy-shell">Your vacancy is live</h2>
        <p className="mt-2 text-slate-800">It stays open for 30 days. {done.visaSafe ? "It shows the 20h Visa Safe badge." : "It is over 20 hours a week, so it does not show the 20h Visa Safe badge."}</p>
        <div className="mt-4 flex flex-wrap gap-3"><Link href="/jobs/employer" className={cta}>Manage Applicants</Link><Link href="/jobs#feed" className={ghost}>See the feed</Link></div>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p role="alert" className="mt-1 text-sm text-red-700">{errors[k]}</p>;
  return (
    <div>
      <ol className="mb-5 flex gap-2 text-sm font-semibold" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={step === i + 1 ? "step" : undefined} className={`flex-1 rounded-full px-3 py-2 text-center ${step === i + 1 ? "bg-top-bar text-white" : "bg-slate-200 text-slate-800"}`}>{i + 1}. {s}</li>
        ))}
      </ol>
      {top && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{top}</p>}

      {step === 1 && (
        <div className="space-y-4">
          <label className="block text-sm font-semibold">Business name<input value={f.businessName} onChange={set("businessName")} autoComplete="organization" className={field} />{err("businessName")}</label>
          <label className="block text-sm font-semibold">WhatsApp number<input value={f.whatsapp} onChange={set("whatsapp")} inputMode="tel" autoComplete="tel" className={field} />{err("whatsapp")}</label>
          <label className="block text-sm font-semibold">Business postcode<input value={f.postcode} onChange={set("postcode")} autoComplete="postal-code" className={field} />{err("postcode")}</label>
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <label className="block text-sm font-semibold">Job title<input value={f.title} onChange={set("title")} className={field} />{err("title")}</label>
          <label className="block text-sm font-semibold">Track
            <select value={f.track} onChange={set("track")} className={field}>{(Object.keys(TRACK_LABEL) as Track[]).map((t) => <option key={t} value={t}>{TRACK_LABEL[t]}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold">Category
            <select value={f.category} onChange={set("category")} className={field}>{Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold">Worker age band (sets the minimum wage)
            <select value={f.ageBand} onChange={set("ageBand")} className={field}>{rates.map((r) => <option key={r.band} value={r.band}>{r.label}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold">Pay per hour (&pound;)
            <input value={f.pay} onChange={set("pay")} inputMode="decimal" className={field} aria-describedby="pay-hint" />
          </label>
          <p id="pay-hint" className="text-sm text-slate-700">{min !== undefined ? `National Minimum Wage for this band: ${pounds(min)} per hour. Lower pay cannot be posted.` : "Pay must be at or above the National Minimum Wage."}</p>
          {err("pay")}
          <label className="block text-sm font-semibold">Hours per week<input value={f.hours} onChange={set("hours")} inputMode="decimal" className={field} />{err("hours")}</label>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-4">
          <label className="block text-sm font-semibold">Shift (for example Weekend Evenings)<input value={f.shiftText} onChange={set("shiftText")} className={field} />{err("shiftText")}</label>
          <label className="block text-sm font-semibold">Job postcode<input value={f.jobPostcode} onChange={set("jobPostcode")} className={field} />{err("postcode")}</label>
          <label className="block text-sm font-semibold">Description<textarea value={f.description} onChange={set("description")} rows={5} className={field} />{err("description")}</label>
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-800">{f.title}: {f.pay && pounds(Math.round(parseFloat(f.pay) * 100))} / Hr, {f.hours} hours a week. Posting is free.</p>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className={ghost}>Back</button>}
        {step < 3 ? <button type="button" onClick={next} disabled={busy} className={cta}>Next</button> : <button type="button" onClick={submit} disabled={busy} className={cta}>{busy ? "Posting..." : "Post vacancy"}</button>}
      </div>
    </div>
  );
}

export default function PostWizard({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to post a vacancy">{() => <Wizard apiBase={apiBase} />}</HubGate>;
}
