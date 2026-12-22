"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import HubGate from "@/components/housing/HubGate";
import Stepper from "@/components/Stepper";
import { ApiError } from "@/lib/admin-session";
import { shrinkImage } from "@/lib/shrink-image";
import { getBusinessProfile, type Member } from "@/lib/member-api";
import { EPC_RATINGS } from "@/lib/housing-tools";
import {
  KIND_LABEL, LEGAL_TEXT, MAX_IMAGES, POST_STEPS, createHousingListing, emptyPost, hasErrors, stepForField, validatePostStep, ANTI_SCAM_BANNER,
  type Errors, type HousingKind, type PostValues,
} from "@/lib/housing-api";

// The 4 step post wizard. The browser checks each step and the API checks everything again; its field errors are shown
// on the step that owns the field. The first two listings of an account are held for review.

const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const btn = "press touch-manipulation select-none inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold";
const Err = ({ id, msg }: { id: string; msg?: string }) => (msg ? <p id={id} role="alert" className="mt-1 text-sm text-red-700">{msg}</p> : null);
const chk = "flex min-h-12 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 text-base";

export default function PostWizard({ apiBase }: { apiBase: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in or create an account to post a room or sublet">
      {(member) => <Flow apiBase={apiBase} member={member} />}
    </HubGate>
  );
}

function Flow({ apiBase, member }: { apiBase: string; member: Member }) {
  const [v, setV] = useState<PostValues>({ ...emptyPost, whatsapp: member.phone ?? "", postcode: member.postcode ?? "" });
  const [files, setFiles] = useState<File[]>([]);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ slug: string; held: boolean } | null>(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    getBusinessProfile(apiBase).then(({ data }) => {
      const s = (k: string) => (typeof data[k] === "string" ? (data[k] as string) : "");
      setV((p) => ({ ...p, whatsapp: p.whatsapp || s("whatsapp"), postcode: p.postcode || s("postcode") }));
    }).catch(() => undefined);
  }, [apiBase]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const set = <K extends keyof PostValues>(k: K, val: PostValues[K]) => setV((p) => ({ ...p, [k]: val }));

  function next() {
    const e = validatePostStep(step, v);
    setErrors(e);
    if (!hasErrors(e)) setStep(step + 1);
  }
  async function submit() {
    for (let s = 0; s <= 3; s++) {
      const e = validatePostStep(s, v);
      if (hasErrors(e)) { setErrors(e); setStep(s); return; }
    }
    setBusy(true);
    setFormError("");
    try {
      setDone(await createHousingListing(apiBase, v, files));
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = err.fieldErrors ?? {};
        if (Object.keys(fe).length) {
          setErrors(fe);
          setStep(Math.min(...Object.keys(fe).map(stepForField)));
        }
        setFormError(err.message);
      } else setFormError("Could not post the listing. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6" aria-live="polite">
        <CheckCircle2 className="h-8 w-8 text-green-700" aria-hidden="true" />
        <h2 className="mt-3 font-heading text-xl font-bold text-navy-shell">{done.held ? "Thank you. Your listing is waiting for review." : "Your listing is live."}</h2>
        <p className="mt-2 text-slate-700">{done.held ? "Our team checks your first listings before they appear. You can see its status in My Housing." : "Tenants can now find it and write to you."}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/housing/my" className={`${btn} bg-top-bar text-white hover:bg-navy-shell`}>My Housing</Link>
          {!done.held && <Link href={`/housing/listing/${done.slug}`} className={`${btn} border border-slate-300 bg-white text-navy-shell`}>View listing</Link>}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-2xl space-y-5">
      <Stepper steps={[...POST_STEPS]} current={step} />
      <div role="note" className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 ring-1 ring-amber-300">{ANTI_SCAM_BANNER}</div>
      {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}

      {step === 0 && (
        <fieldset className="space-y-4">
          <legend className="font-heading text-lg font-bold text-navy-shell">What are you offering?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(KIND_LABEL) as HousingKind[]).map((k) => (
              <label key={k} className={`${chk} ${v.kind === k ? "border-top-bar ring-2 ring-top-bar" : ""}`}>
                <input type="radio" name="kind" checked={v.kind === k} onChange={() => { set("kind", k); if (k === "STUDENT_SUBLET") set("term", "SHORT"); if (k !== "ROOM_SHARE") set("femaleOnly", false); }} className="h-5 w-5" />{KIND_LABEL[k]}
              </label>
            ))}
          </div>
          <Err id="e-kind" msg={errors.kind} />
          <div className="grid gap-2 sm:grid-cols-2">
            {([["SHORT", "Short term (1-3 months)"], ["LONG", "Long term (6-12 months)"]] as const).map(([t, l]) => (
              <label key={t} className={`${chk} ${v.term === t ? "border-top-bar ring-2 ring-top-bar" : ""}`}>
                <input type="radio" name="term" checked={v.term === t} onChange={() => set("term", t)} className="h-5 w-5" />{l}
              </label>
            ))}
          </div>
          <Err id="e-term" msg={errors.term} />
        </fieldset>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div><label htmlFor="h-title" className="text-sm font-semibold">Title</label><input id="h-title" value={v.title} maxLength={120} onChange={(e) => set("title", e.target.value)} className={input} aria-invalid={!!errors.title} /><Err id="e-title" msg={errors.title} /></div>
          <div><label htmlFor="h-desc" className="text-sm font-semibold">Description</label><textarea id="h-desc" rows={5} maxLength={2000} value={v.description} onChange={(e) => set("description", e.target.value)} className={`${input} py-2`} /><Err id="e-desc" msg={errors.description} /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label htmlFor="h-rent" className="text-sm font-semibold">Rent (£)</label><input id="h-rent" inputMode="decimal" value={v.rent} onChange={(e) => set("rent", e.target.value)} className={input} /><Err id="e-rent" msg={errors.rent} /></div>
            <div><label htmlFor="h-per" className="text-sm font-semibold">Per</label><select id="h-per" value={v.rentPeriod} onChange={(e) => set("rentPeriod", e.target.value as "PW" | "PCM")} className={input}><option value="PCM">Month</option><option value="PW">Week</option></select></div>
            <div><label htmlFor="h-dep" className="text-sm font-semibold">Deposit (£)</label><input id="h-dep" inputMode="decimal" value={v.deposit} onChange={(e) => set("deposit", e.target.value)} className={input} /><Err id="e-dep" msg={errors.deposit} /></div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={chk}><input type="checkbox" checked={v.billsIncluded} onChange={(e) => set("billsIncluded", e.target.checked)} className="h-5 w-5" />Bills included</label>
            <label className={chk}><input type="checkbox" checked={v.councilTaxExempt} onChange={(e) => set("councilTaxExempt", e.target.checked)} className="h-5 w-5" />Council tax exempt (students)</label>
            <label className={chk}><input type="checkbox" checked={v.accessible} onChange={(e) => set("accessible", e.target.checked)} className="h-5 w-5" />Accessible housing</label>
            {v.kind === "ROOM_SHARE" && <label className={chk}><input type="checkbox" checked={v.femaleOnly} onChange={(e) => set("femaleOnly", e.target.checked)} className="h-5 w-5" />Female only</label>}
          </div>
          <Err id="e-fem" msg={errors.femaleOnly} />
          {v.billsIncluded && <div><label htmlFor="h-bn" className="text-sm font-semibold">Which bills (optional)</label><input id="h-bn" value={v.billsNote} maxLength={200} onChange={(e) => set("billsNote", e.target.value)} className={input} placeholder="Gas & Water Included" /></div>}
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label htmlFor="h-epc" className="text-sm font-semibold">EPC rating</label><select id="h-epc" value={v.epcRating} onChange={(e) => set("epcRating", e.target.value)} className={input}><option value="">Not known</option>{EPC_RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}</select></div>
            <div><label htmlFor="h-bed" className="text-sm font-semibold">Bedrooms</label><input id="h-bed" inputMode="numeric" value={v.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} className={input} /></div>
            <div />
            <div><label htmlFor="h-from" className="text-sm font-semibold">Available from</label><input id="h-from" type="date" value={v.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} className={input} /></div>
            <div><label htmlFor="h-to" className="text-sm font-semibold">Available until</label><input id="h-to" type="date" value={v.availableTo} onChange={(e) => set("availableTo", e.target.value)} className={input} /><Err id="e-to" msg={errors.availableTo} /></div>
          </div>
          <div><label htmlFor="h-vid" className="text-sm font-semibold">Video walkthrough link (optional, YouTube or Vimeo)</label><input id="h-vid" type="url" inputMode="url" value={v.videoUrl} maxLength={200} onChange={(e) => set("videoUrl", e.target.value)} className={input} placeholder="https://youtu.be/..." /><p className="mt-1 text-xs text-slate-700">About 30 seconds is enough.</p><Err id="e-vid" msg={errors.videoUrl} /></div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div><label htmlFor="h-pc" className="text-sm font-semibold">Postcode (SA1 to SA34)</label><input id="h-pc" value={v.postcode} onChange={(e) => set("postcode", e.target.value)} className={`${input} uppercase`} autoComplete="postal-code" /><Err id="e-pc" msg={errors.postcode} /></div>
          <label className={chk}><input type="checkbox" checked={v.hideFullAddress} onChange={(e) => set("hideFullAddress", e.target.checked)} className="h-5 w-5" />Show only the postcode area (recommended)</label>
          <div><label htmlFor="h-wa" className="text-sm font-semibold">WhatsApp number</label><input id="h-wa" inputMode="tel" value={v.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} className={input} /><Err id="e-wa" msg={errors.whatsapp} /></div>
          <div><label htmlFor="h-ph" className="text-sm font-semibold">Phone (optional)</label><input id="h-ph" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} className={input} /><Err id="e-ph" msg={errors.phone} /></div>
          <p className="text-sm text-slate-700">Privacy first: your numbers stay hidden. Tenants can only send a secure message or request contact details, and you decide whether to share them.</p>
          <div>
            <label htmlFor="h-img" className="text-sm font-semibold">Photos (up to {MAX_IMAGES})</label>
            <input id="h-img" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={async (e) => setFiles(await Promise.all(Array.from(e.target.files ?? []).slice(0, MAX_IMAGES).map(shrinkImage)))} className="mt-1 block min-h-12 w-full text-base" />
            <p className="mt-1 text-xs text-slate-700">Each photo is stamped with &quot;Property of BayConnect {v.postcode.trim().split(/\s+/)[0]?.toUpperCase() || "SA1"} - Anti-Scam Protected&quot;.</p>
            <Err id="e-img" msg={errors.images} />
            {previews.length > 0 && <ul className="mt-2 flex gap-2 overflow-x-auto">{previews.map((u) => <li key={u}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-16 w-16 rounded object-cover" /></li>)}</ul>}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <dl className="grid gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
            <div><dt className="font-semibold">Type</dt><dd>{v.kind ? KIND_LABEL[v.kind] : ""}, {v.term === "SHORT" ? "1-3 months" : "6-12 months"}</dd></div>
            <div><dt className="font-semibold">Title</dt><dd>{v.title}</dd></div>
            <div><dt className="font-semibold">Rent</dt><dd>£{v.rent} per {v.rentPeriod === "PW" ? "week" : "month"}</dd></div>
            <div><dt className="font-semibold">Postcode</dt><dd>{v.postcode.toUpperCase()}{v.hideFullAddress ? " (area only shown)" : ""}</dd></div>
            <div><dt className="font-semibold">Photos</dt><dd>{files.length}</dd></div>
            <div><dt className="font-semibold">Contact</dt><dd>Secure Mode, numbers hidden</dd></div>
          </dl>
          <label className={`${chk} items-start py-3`}><input type="checkbox" checked={v.legalAcknowledged} onChange={(e) => set("legalAcknowledged", e.target.checked)} className="mt-1 h-5 w-5 shrink-0" aria-describedby="e-legal" />{LEGAL_TEXT}</label>
          <Err id="e-legal" msg={errors.legalAcknowledged} />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {step > 0 && <button type="button" onClick={() => { setErrors({}); setStep(step - 1); }} className={`${btn} border border-slate-300 bg-white text-navy-shell`}>Back</button>}
        {step < 3 ? <button type="button" onClick={next} className={`${btn} bg-top-bar text-white hover:bg-navy-shell`}>Next</button>
          : <button type="button" onClick={submit} disabled={busy} className={`${btn} bg-top-bar text-white hover:bg-navy-shell disabled:opacity-60`}>{busy ? "Posting..." : "Post free"}</button>}
      </div>
    </div>
  );
}
