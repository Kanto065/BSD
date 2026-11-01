"use client";

import { useEffect, useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";

// Jobs hub admin: employer badge levels, vacancies, National Minimum Wage rates, term dates and the training directory.
// The API is bsd-api admin.jobs.ts. Every change there is audited.

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };
type Employer = { id: string; businessName: string; badge: string; postcode: string; createdAt: string; user: { name: string; email: string }; _count: { jobs: number } };
type Vacancy = { id: string; title: string; status: string; payPence: number; ageBand: string; hoursPerWeek: number; removalReason: string | null; createdAt: string; employer: { businessName: string }; _count: { applications: number } };
type Rate = { band: string; label: string; minAge: number | null; maxAge: number | null; pence: number; effectiveFrom: string };
type Term = { id: string; label: string; startsOn: string; endsOn: string };
type Course = { id: string; title: string; provider: string; summary: string; eligibility: string | null; category: string; applyUrl: string; open: boolean; published: boolean; sortOrder: number };

const BADGES = ["NONE", "COMMUNITY_VERIFIED", "BSD_VERIFIED", "TRUSTED", "PRIVILEGE_PARTNER"];
const CATS = ["esol", "care", "digital", "driving", "other"];
const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;
const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

function useAct(reload: () => Promise<void>) {
  const { api } = useSession();
  const [error, setError] = useState<unknown>(null);
  const act = async (path: string, method: string, body?: unknown) => {
    try {
      await api(path, { method, body });
      setError(null);
      await reload();
    } catch (e) {
      setError(e);
    }
  };
  return { error, act };
}

function Employers() {
  const [pageNo, setPageNo] = useState(1);
  const [q, setQ] = useState("");
  const { data, error, reload } = useAdminData<Paged<Employer>>(`/jobs/employers?page=${pageNo}&q=${encodeURIComponent(q)}`);
  const a = useAct(reload);
  return (
    <div>
      <input aria-label="Search employers" placeholder="Search business or email" value={q} onChange={(e) => { setQ(e.target.value); setPageNo(1); }} className={`${inputClass} mb-4 max-w-sm`} />
      <ErrorNote error={error ?? a.error} />
      <div className="space-y-3">
        {data?.items.map((e) => (
          <Card key={e.id}>
            <p className="font-semibold text-brand-navy">{e.businessName} <span className="text-sm font-normal text-slate-600">({e._count.jobs} vacancies)</span></p>
            <p className="text-sm text-slate-600">{e.user.name} · {e.user.email} · {e.postcode} · {fmtDate(e.createdAt)}</p>
            <label className="mt-2 block text-sm font-semibold text-slate-800">Badge level
              <select value={e.badge} onChange={(ev) => void a.act(`/jobs/employers/${e.id}/badge`, "PATCH", { badge: ev.target.value })} className={`${inputClass} max-w-xs`}>
                {BADGES.map((b) => <option key={b} value={b}>{b.replace(/_/g, " ")}</option>)}
              </select>
            </label>
          </Card>
        ))}
        {data && data.items.length === 0 && <p className="text-sm text-slate-600">No employers yet.</p>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Vacancies() {
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<Paged<Vacancy>>(`/jobs/vacancies?page=${pageNo}`);
  const a = useAct(reload);
  return (
    <div>
      <ErrorNote error={error ?? a.error} />
      <div className="space-y-3">
        {data?.items.map((v) => (
          <Card key={v.id}>
            <p className="font-semibold text-brand-navy">{v.title} <span className="text-sm font-normal text-slate-600">· {v.employer.businessName}</span></p>
            <p className="text-sm text-slate-600">{v.status} · £{(v.payPence / 100).toFixed(2)}/hr ({v.ageBand}) · {v.hoursPerWeek}h/week · {v._count.applications} applicants · {fmtDate(v.createdAt)}</p>
            {v.removalReason && <p className="text-sm text-red-800">Removed: {v.removalReason}</p>}
            {v.status !== "REMOVED" && (
              <button type="button" className={`${ghost} mt-2`} onClick={() => { const reason = window.prompt("Reason shown to the employer"); if (reason) void a.act(`/jobs/vacancies/${v.id}/remove`, "POST", { reason }); }}>Remove</button>
            )}
          </Card>
        ))}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Nmw() {
  const { api } = useSession();
  const { data, error, reload } = useAdminData<{ rates: Rate[] }>("/jobs/nmw");
  const [rows, setRows] = useState<Rate[] | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (data && rows === null) setRows(data.rates); }, [data, rows]);
  const edit = (i: number, patch: Partial<Rate>) => setRows((r) => r && r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  async function save() {
    try {
      await api("/jobs/nmw", { method: "PUT", body: { rates: rows } });
      setErr(null);
      setSaved(true);
      await reload();
    } catch (e) { setErr(e); setSaved(false); }
  }
  return (
    <div>
      <p className="mb-3 max-w-[70ch] text-sm text-slate-700">Job posts are checked against these rates. For each age band the rate with the latest effective date that has already started applies. Add a new row with a future date for the next rate change. Rows marked CLIENT-REVIEW are placeholders until the client confirms the figures.</p>
      <ErrorNote error={error ?? err} />
      <div className="space-y-3">
        {rows?.map((r, i) => (
          <Card key={i}>
            <div className="grid gap-2 sm:grid-cols-6">
              <label className="text-xs font-semibold">Band<input value={r.band} onChange={(e) => edit(i, { band: e.target.value.toUpperCase() })} className={inputClass} /></label>
              <label className="text-xs font-semibold sm:col-span-2">Label<input value={r.label} onChange={(e) => edit(i, { label: e.target.value })} className={inputClass} /></label>
              <label className="text-xs font-semibold">Pound per hour<input type="number" step="0.01" min="0" value={(r.pence / 100).toFixed(2)} onChange={(e) => edit(i, { pence: Math.round(parseFloat(e.target.value || "0") * 100) })} className={inputClass} /></label>
              <label className="text-xs font-semibold">Effective from<input type="date" value={r.effectiveFrom} onChange={(e) => edit(i, { effectiveFrom: e.target.value })} className={inputClass} /></label>
              <button type="button" className={`${ghost} self-end`} onClick={() => setRows((x) => x && x.filter((_, j) => j !== i))}>Remove row</button>
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-4 flex gap-3">
        <button type="button" className={ghost} onClick={() => setRows((r) => [...(r ?? []), { band: "21_PLUS", label: "New rate", minAge: null, maxAge: null, pence: 0, effectiveFrom: new Date().toISOString().slice(0, 10) }])}>Add row</button>
        <button type="button" className={solid} onClick={save}>Save rates</button>
        {saved && <p role="status" className="self-center text-sm text-emerald-800">Saved.</p>}
      </div>
    </div>
  );
}

function Terms() {
  const { data, error, reload } = useAdminData<{ items: Term[] }>("/jobs/terms");
  const a = useAct(reload);
  const [f, setF] = useState({ label: "", startsOn: "", endsOn: "" });
  return (
    <div>
      <p className="mb-3 max-w-[70ch] text-sm text-slate-700">The 17 and 19.5 hour student rules apply only in weeks that overlap a term below. With no term dates at all, every week counts as term time.</p>
      <ErrorNote error={error ?? a.error} />
      <ul className="mb-4 space-y-2">
        {data?.items.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
            <span>{t.label}: {t.startsOn} to {t.endsOn}</span>
            <button type="button" className={ghost} onClick={() => void a.act(`/jobs/terms/${t.id}`, "DELETE")}>Delete</button>
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); void a.act("/jobs/terms", "POST", f).then(() => setF({ label: "", startsOn: "", endsOn: "" })); }} className="grid gap-2 sm:grid-cols-4 sm:items-end">
        <label className="text-xs font-semibold">Label<input required value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold">Starts<input required type="date" value={f.startsOn} onChange={(e) => setF({ ...f, startsOn: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold">Ends<input required type="date" value={f.endsOn} onChange={(e) => setF({ ...f, endsOn: e.target.value })} className={inputClass} /></label>
        <button type="submit" className={solid}>Add term</button>
      </form>
    </div>
  );
}

const EMPTY: Omit<Course, "id"> = { title: "", provider: "", summary: "", eligibility: "", category: "esol", applyUrl: "https://", open: true, published: true, sortOrder: 0 };

function Training() {
  const { data, error, reload } = useAdminData<{ items: Course[] }>("/jobs/training");
  const a = useAct(reload);
  const [editing, setEditing] = useState<string | null>(null);
  const [f, setF] = useState<Omit<Course, "id">>(EMPTY);
  const body = () => ({ ...f, eligibility: f.eligibility || null, sortOrder: Number(f.sortOrder) || 0 });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await a.act(editing ? `/jobs/training/${editing}` : "/jobs/training", editing ? "PUT" : "POST", body());
    setEditing(null);
    setF(EMPTY);
  }
  return (
    <div>
      <ErrorNote error={error ?? a.error} />
      <form onSubmit={submit} className="mb-6 grid gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <label className="text-xs font-semibold">Title<input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold">Provider<input required value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold sm:col-span-2">Summary<textarea required value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold">Eligibility<input value={f.eligibility ?? ""} onChange={(e) => setF({ ...f, eligibility: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold">Category<select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inputClass}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="text-xs font-semibold sm:col-span-2">Official apply link (https)<input required type="url" value={f.applyUrl} onChange={(e) => setF({ ...f, applyUrl: e.target.value })} className={inputClass} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.open} onChange={(e) => setF({ ...f, open: e.target.checked })} />Open for applications</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />Published</label>
        <label className="text-xs font-semibold">Sort order<input type="number" min="0" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) })} className={inputClass} /></label>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className={solid}>{editing ? "Save course" : "Add course"}</button>
          {editing && <button type="button" className={ghost} onClick={() => { setEditing(null); setF(EMPTY); }}>Cancel</button>}
        </div>
      </form>
      <div className="space-y-3">
        {data?.items.map((c) => (
          <Card key={c.id}>
            <p className="font-semibold text-brand-navy">{c.title} <span className="text-sm font-normal text-slate-600">· {c.provider} · {c.category} · {c.open ? "Open" : "Closed"} · {c.published ? "Published" : "Hidden"}</span></p>
            <div className="mt-2 flex gap-2">
              <button type="button" className={ghost} onClick={() => { const { id: _id, ...rest } = c; setEditing(c.id); setF(rest); window.scrollTo({ top: 0 }); }}>Edit</button>
              <button type="button" className={ghost} onClick={() => { if (window.confirm("Delete this course?")) void a.act(`/jobs/training/${c.id}`, "DELETE"); }}>Delete</button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function JobsAdminPage() {
  const { admin } = useSession();
  const isAdmin = atLeast(admin?.role, "ADMIN");
  const tabs = ["Employers", "Vacancies", ...(isAdmin ? ["Minimum wage", "Term dates", "Training"] : [])];
  const [tab, setTab] = useState("Employers");
  return (
    <div>
      <PageTitle sub="Employer badge levels, vacancies, the National Minimum Wage rates, student term dates and the training directory.">Jobs</PageTitle>
      <div role="tablist" aria-label="Jobs" className="mb-5 flex flex-wrap gap-2">
        {tabs.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={pill(tab === t)}>{t}</button>)}
      </div>
      {tab === "Employers" && <Employers />}
      {tab === "Vacancies" && <Vacancies />}
      {tab === "Minimum wage" && isAdmin && <Nmw />}
      {tab === "Term dates" && isAdmin && <Terms />}
      {tab === "Training" && isAdmin && <Training />}
    </div>
  );
}
