"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { offerReportMessage } from "@/lib/directory-actions";

// "Report expired deal or incorrect terms" under an offer (Master Document v1.1). It uses the existing "request an
// update" queue for the listing, so the BSD team sees it with the other requests about this business.

const field = "mt-1 min-h-12 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base focus:border-brand-blue focus:outline-none aria-[invalid=true]:border-red-600";

export default function OfferReport({ apiBase, slug, offerTitle, idPrefix = "or" }: { apiBase: string; slug: string; offerTitle: string; idPrefix?: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", email: "", details: "", companyWebsite: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError("");
    try {
      const res = await fetch(`${apiBase}/businesses/${encodeURIComponent(slug)}/request-update`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: f.name, email: f.email, companyWebsite: f.companyWebsite, message: offerReportMessage(offerTitle, f.details) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setDone(data.message ?? "Thank you. We have received your report.");
      else if (res.status === 429) setFormError("You have sent several reports in a short time. Please try again in an hour.");
      else if (data.fieldErrors) setErrors(data.fieldErrors);
      else setFormError("Something went wrong. Please try again.");
    } catch {
      setFormError("We could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="mt-3 flex items-start gap-2 text-sm font-medium text-green-900">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        {done}
      </p>
    );
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-12 items-center gap-2 rounded-md px-1 text-sm font-semibold text-amber-900 underline hover:text-amber-950"
      >
        <Flag className="h-4 w-4" aria-hidden="true" />
        Report expired deal or incorrect terms
      </button>
      {open && (
        <form noValidate onSubmit={submit} className="mt-2 space-y-3 rounded-lg border border-amber-200 bg-white p-4">
          <div>
            <label htmlFor={`${idPrefix}-name`} className="text-sm font-semibold text-brand-navy">Your name</label>
            <input id={`${idPrefix}-name`} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={errors.name ? true : undefined} className={field} />
            {errors.name && <p className="mt-1 text-sm text-red-700">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor={`${idPrefix}-email`} className="text-sm font-semibold text-brand-navy">Your email</label>
            <input id={`${idPrefix}-email`} type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={errors.email ? true : undefined} className={field} />
            {errors.email && <p className="mt-1 text-sm text-red-700">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor={`${idPrefix}-details`} className="text-sm font-semibold text-brand-navy">
              What is wrong? <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <textarea id={`${idPrefix}-details`} rows={3} maxLength={1500} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} className={field} />
          </div>
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor={`${idPrefix}-company`}>Company website</label>
            <input id={`${idPrefix}-company`} tabIndex={-1} autoComplete="off" value={f.companyWebsite} onChange={(e) => setF({ ...f, companyWebsite: e.target.value })} />
          </div>
          {formError && <p role="alert" className="text-sm font-medium text-red-700">{formError}</p>}
          <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center gap-2 rounded-md bg-brand-blue px-5 py-2 text-sm font-semibold text-white hover:bg-brand-navy disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Send report
          </button>
        </form>
      )}
    </div>
  );
}
