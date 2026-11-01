"use client";

import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { COVER_COPY, CV_COPY, VAULT_COPY, coverLetter, cvText, emptyCv, letterErrors, lines, type Cv, type LetterInput } from "@/lib/jobs-extras";

const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";
const btn = "press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell disabled:opacity-60";
const ghost = "press min-h-12 rounded-full border border-slate-300 px-5 text-sm font-semibold text-navy-shell hover:bg-slate-50";
const errText = (e: unknown) => (e instanceof ApiError ? `${e.message} ${Object.values(e.fieldErrors).join(" ")}` : "Something went wrong.");

// ---- J3 CV builder and J5 cover letter ----

export function CvBuilder({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to build your CV">{(m) => <Builder apiBase={apiBase} name={m.name} />}</HubGate>;
}

function Builder({ apiBase, name }: { apiBase: string; name: string }) {
  const [cv, setCv] = useState<Cv>({ ...emptyCv(), fullName: name });
  const [expText, setExpText] = useState("");
  const [eduText, setEduText] = useState("");
  const [step, setStep] = useState(0);
  const [score, setScore] = useState<{ score: number; tips: string[] }>({ score: 0, tips: [] });
  const [hours, setHours] = useState(0);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    void apiCall<{ data: Cv | null; score: number; tips: string[]; volunteerHours: number }>(apiBase, "jobs/cv").then((r) => {
      setHours(r.volunteerHours);
      setScore({ score: r.score, tips: r.tips });
      if (r.data) {
        setCv(r.data);
        setExpText(r.data.experience.map((e) => [`${e.role} | ${e.employer} | ${e.from} | ${e.to}`, ...e.bullets].join("\n")).join("\n\n"));
        setEduText(r.data.education.map((e) => `${e.course} | ${e.place} | ${e.year}`).join("\n"));
      }
    }).catch(() => undefined);
  }, [apiBase]);

  const build = useCallback((): Cv => ({
    ...cv,
    experience: expText.split(/\n\s*\n/).map((block) => {
      const [head = "", ...bullets] = lines(block);
      const [role = "", employer = "", from = "", to = ""] = head.split("|").map((x) => x.trim());
      return { role, employer, from, to, bullets };
    }).filter((e) => e.role),
    education: lines(eduText).map((l) => {
      const [course = "", place = "", year = ""] = l.split("|").map((x) => x.trim());
      return { course, place, year };
    }).filter((e) => e.course),
  }), [cv, expText, eduText]);

  async function save() {
    setMsg("");
    try {
      const r = await apiCall<{ score: number; tips: string[] }>(apiBase, "jobs/cv", { method: "PUT", body: build() });
      setScore(r);
      setMsg("Saved.");
    } catch (e) {
      setMsg(errText(e));
    }
  }
  const set = <K extends keyof Cv>(k: K, v: Cv[K]) => setCv({ ...cv, [k]: v });
  const full = build();

  return (
    <div className="space-y-4">
      <p className="text-slate-800">{CV_COPY.noPhoto}</p>
      <ol className="flex flex-wrap gap-2 text-sm" aria-label="Steps">{CV_COPY.steps.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={`rounded-full px-3 py-1 font-semibold ${i === step ? "bg-top-bar text-white" : "bg-slate-100 text-slate-800"}`}>{i + 1}. {s}</li>)}</ol>
      <p aria-live="polite" className="text-sm font-semibold text-navy-shell">CV completeness: {score.score}%{score.tips.length > 0 && <span className="font-normal text-slate-700"> · {score.tips[0]}</span>}</p>

      {step === 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Full name<input className={field} value={cv.fullName} onChange={(e) => set("fullName", e.target.value)} /></label>
          <label className="text-sm font-semibold">Email<input className={field} type="email" value={cv.email} onChange={(e) => set("email", e.target.value)} /></label>
          <label className="text-sm font-semibold">Phone<input className={field} value={cv.phone} onChange={(e) => set("phone", e.target.value)} /></label>
          <label className="text-sm font-semibold">Town or postcode area<input className={field} value={cv.area} onChange={(e) => set("area", e.target.value)} placeholder="Swansea SA1" /></label>
          <label className="text-sm font-semibold sm:col-span-2">Short profile<textarea className={field} rows={3} maxLength={600} value={cv.summary} onChange={(e) => set("summary", e.target.value)} /></label>
        </div>
      )}
      {step === 1 && (
        <div className="space-y-3">
          <label className="block text-sm font-semibold">Skills (one per line)<textarea className={field} rows={4} value={cv.skills.join("\n")} onChange={(e) => set("skills", lines(e.target.value))} /></label>
          <label className="block text-sm font-semibold">Work history. First line: Role | Employer | From | To. Then one bullet per line. Leave a blank line between jobs.<textarea className={field} rows={7} value={expText} onChange={(e) => setExpText(e.target.value)} placeholder={"Waiter | Bengal Spice | 2025 | 2026\nServed up to 40 covers a night\nHandled cash and card payments"} /></label>
          <label className="block text-sm font-semibold">Education (Course | Place | Year, one per line)<textarea className={field} rows={3} value={eduText} onChange={(e) => setEduText(e.target.value)} /></label>
          <label className="block text-sm font-semibold">Languages (one per line)<textarea className={field} rows={2} value={cv.languages.join("\n")} onChange={(e) => set("languages", lines(e.target.value))} /></label>
          <label className="flex min-h-12 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={cv.includeVolunteering} onChange={(e) => set("includeVolunteering", e.target.checked)} />Add my verified volunteer hours ({hours} h)</label>
        </div>
      )}
      {step === 2 && (
        <div>
          <pre className="cv-print whitespace-pre-wrap rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-900">{cvText(full, hours)}</pre>
          <p className="mt-2 text-sm text-slate-700">{CV_COPY.pdfNote}</p>
          <button type="button" className={`${ghost} mt-2`} onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {step > 0 && <button type="button" className={ghost} onClick={() => setStep(step - 1)}>Back</button>}
        {step < 2 && <button type="button" className={btn} onClick={() => setStep(step + 1)}>Next</button>}
        <button type="button" className={step === 2 ? btn : ghost} onClick={save}>Save CV</button>
      </div>
      {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
    </div>
  );
}

export function CoverLetter({ name }: { name?: string }) {
  const [i, setI] = useState<LetterInput>({ name: name ?? "", role: "", company: "", why: "", strengths: "", availability: "" });
  const [out, setOut] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const t = (k: keyof LetterInput, label: string) => (
    <label className="block text-sm font-semibold">{label}<input className={field} value={i[k]} onChange={(e) => setI({ ...i, [k]: e.target.value })} />{errs[k] && <span role="alert" className="text-sm font-normal text-red-800">{errs[k]}</span>}</label>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); const er = letterErrors(i); setErrs(er); setOut(Object.keys(er).length ? null : coverLetter(i)); }} className="space-y-3">
      {t("name", "Your name")}{t("role", "Job title")}{t("company", "Company")}
      <label className="block text-sm font-semibold">Why this job (one or two sentences)<textarea className={field} rows={2} value={i.why} onChange={(e) => setI({ ...i, why: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Your strengths (one per line)<textarea className={field} rows={3} value={i.strengths} onChange={(e) => setI({ ...i, strengths: e.target.value })} /></label>
      {t("availability", "Availability (optional)")}
      <button type="submit" className={btn}>Build cover letter</button>
      {out && (
        <div>
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-900">{out}</pre>
          <button type="button" className={`${ghost} mt-2`} onClick={() => void navigator.clipboard?.writeText(out)}>Copy text</button>
        </div>
      )}
    </form>
  );
}

// ---- J4 vault ----

type VaultView = { ni: { set: boolean; hint: string | null }; shareCode: { set: boolean; expiresAt: string | null } };

export function Vault({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to open your vault">{() => <VaultBody apiBase={apiBase} />}</HubGate>;
}

function VaultBody({ apiBase }: { apiBase: string }) {
  const [v, setV] = useState<VaultView | null>(null);
  const [ni, setNi] = useState("");
  const [sc, setSc] = useState("");
  const [shown, setShown] = useState<{ field: string; value: string } | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => apiCall<VaultView>(apiBase, "jobs/vault").then(setV).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), 30_000);
    return () => clearTimeout(t);
  }, [shown]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    try {
      await apiCall(apiBase, "jobs/vault", { method: "PUT", body: { ...(ni ? { niNumber: ni } : {}), ...(sc ? { shareCode: sc } : {}) } });
      setNi("");
      setSc("");
      setMsg("Saved and encrypted.");
      await load();
    } catch (err) {
      setMsg(errText(err));
    }
  }
  async function reveal(f: "ni" | "shareCode") {
    const r = await apiCall<{ value: string }>(apiBase, "jobs/vault/reveal", { body: { field: f } }).catch(() => null);
    setShown(r ? { field: f, value: r.value } : null);
  }

  return (
    <div className="space-y-4">
      <p className="text-slate-800">{VAULT_COPY.note}</p>
      {v && (
        <ul className="space-y-1 text-slate-900">
          <li>National Insurance number: {v.ni.set ? <>saved (ends {v.ni.hint}) <button type="button" className={ghost} onClick={() => reveal("ni")}>Show for 30 seconds</button></> : "not saved"}</li>
          <li>Share code: {v.shareCode.set ? <>saved, wiped {v.shareCode.expiresAt ? new Date(v.shareCode.expiresAt).toLocaleString("en-GB") : ""} <button type="button" className={ghost} onClick={() => reveal("shareCode")}>Show for 30 seconds</button></> : "not saved"}</li>
        </ul>
      )}
      {shown && <p role="status" className="rounded-lg bg-amber-50 px-4 py-3 font-mono text-lg text-amber-950 ring-1 ring-amber-300">{shown.value}</p>}
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">National Insurance number<input className={field} value={ni} onChange={(e) => setNi(e.target.value)} placeholder="AB 12 34 56 C" autoComplete="off" /></label>
        <label className="text-sm font-semibold">Home Office share code<input className={field} value={sc} onChange={(e) => setSc(e.target.value)} placeholder="W12 345 678" autoComplete="off" /></label>
        <div><button type="submit" disabled={!ni && !sc} className={btn}>Save to vault</button></div>
      </form>
      {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
      <button type="button" className={ghost} onClick={async () => { if (window.confirm("Delete everything in your vault?")) { await apiCall(apiBase, "jobs/vault", { method: "DELETE" }).catch(() => undefined); setShown(null); await load(); } }}>Delete my vault</button>
    </div>
  );
}

// ---- J7 emergency cover ----

type Cover = { id: string; title: string; note: string; payPence: number; startsAt: string; postcodeDistrict: string; employer: { name: string; badge: string }; applicants: number };

export function CoverBoard({ apiBase, items }: { apiBase: string; items: Cover[] }) {
  const [note, setNote] = useState("");
  async function apply(id: string) {
    setNote("");
    try {
      await apiCall(apiBase, `jobs/cover/${id}/apply`, { method: "POST" });
      setNote("Applied. The employer can see your name.");
    } catch (e) {
      setNote(e instanceof ApiError ? (e.code === "ukvi_locked" ? COVER_COPY.locked : e.message) : "Please sign in to apply.");
    }
  }
  return (
    <div className="space-y-3">
      <ul role="list" className="space-y-3">
        {items.map((c) => (
          <li key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-bold text-red-800">URGENT COVER · {c.postcodeDistrict}</p>
            <p className="font-semibold text-navy-shell">{c.title} at {c.employer.name}</p>
            <p className="text-slate-800">{c.note}</p>
            <p className="text-sm text-slate-700">From {new Date(c.startsAt).toLocaleString("en-GB")} · £{(c.payPence / 100).toFixed(2)} an hour · {c.applicants} applied</p>
            <button type="button" className={`${btn} mt-2`} onClick={() => apply(c.id)}>Apply for Cover</button>
          </li>
        ))}
        {items.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No cover requests right now.</li>}
      </ul>
      {note && <p role="status" className="text-sm font-medium text-slate-900">{note}</p>}
    </div>
  );
}

export function CoverPost({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to request cover">{() => <PostForm apiBase={apiBase} />}</HubGate>;
}

function PostForm({ apiBase }: { apiBase: string }) {
  const [f, setF] = useState({ title: "", note: "", pay: "", ageBand: "21_PLUS", startsAt: "" });
  const [msg, setMsg] = useState("");
  async function post(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiCall(apiBase, "jobs/cover", { body: { title: f.title, note: f.note, payPence: Math.round(parseFloat(f.pay) * 100), ageBand: f.ageBand, startsAt: new Date(f.startsAt).toISOString() } });
      setMsg("Posted. It stays up for 3 days or until you close it.");
    } catch (err) {
      setMsg(errText(err));
    }
  }
  return (
    <form onSubmit={post} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="font-heading text-xl font-bold text-navy-shell">Request cover (needs your business details on the Jobs hub)</h2>
      <label className="block text-sm font-semibold">What do you need<input className={field} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></label>
      <label className="block text-sm font-semibold">Note<textarea className={field} rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} required minLength={10} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Pay per hour (pounds)<input className={field} inputMode="decimal" value={f.pay} onChange={(e) => setF({ ...f, pay: e.target.value })} required /></label>
        <label className="text-sm font-semibold">Worker age band<select className={field} value={f.ageBand} onChange={(e) => setF({ ...f, ageBand: e.target.value })}><option value="21_PLUS">21 and over</option><option value="18_20">18 to 20</option><option value="UNDER_18">Under 18</option></select></label>
      </div>
      <label className="block text-sm font-semibold">Starts<input className={field} type="datetime-local" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} required /></label>
      <button type="submit" className={btn}>Post cover request</button>
      {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
    </form>
  );
}
