"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { apiCall } from "@/lib/member-api";
import { pounds } from "@/lib/jobs-api";

type Row = { id: string; title: string; status: string; payPence: number; expiresAt: string; removalReason: string | null; applicants: number };
type Applicant = { id: string; status: string; note: string | null; createdAt: string; name: string; email: string; phone: string | null; postcodeDistrict: string; studentVerified: boolean };

const btn = "press inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900";

function Applicants({ apiBase, jobId }: { apiBase: string; jobId: string }) {
  const [items, setItems] = useState<Applicant[] | null>(null);
  const load = useCallback(() => apiCall<{ items: Applicant[] }>(apiBase, `jobs/employer/jobs/${jobId}/applicants`).then((r) => setItems(r.items)), [apiBase, jobId]);
  useEffect(() => { void load(); }, [load]);
  const decide = async (id: string, status: string) => { await apiCall(apiBase, `jobs/employer/applications/${id}`, { method: "PATCH", body: { status } }); await load(); };
  if (!items) return <div aria-busy="true" className="mt-3 h-16 animate-pulse rounded-xl bg-slate-200/70" />;
  if (items.length === 0) return <p className="mt-3 text-sm text-slate-700">No applicants yet.</p>;
  return (
    <ul role="list" className="mt-3 space-y-3">
      {items.map((a) => (
        <li key={a.id} className="rounded-xl bg-canvas-light p-3 ring-1 ring-slate-200">
          <p className="font-semibold text-slate-900">{a.name} {a.studentVerified && <span className="ml-1 rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-900">Verified student</span>}</p>
          <p className="text-sm text-slate-700">{a.email}{a.phone ? ` | ${a.phone}` : ""} | {a.postcodeDistrict} | {a.status}</p>
          {a.note && <p className="mt-1 text-sm text-slate-800">&ldquo;{a.note}&rdquo;</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {(["SHORTLISTED", "REJECTED", "HIRED"] as const).map((s) => <button key={s} type="button" onClick={() => decide(a.id, s)} className={btn}>{s.charAt(0) + s.slice(1).toLowerCase()}</button>)}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Body({ apiBase }: { apiBase: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => apiCall<{ items: Row[] }>(apiBase, "jobs/employer/jobs").then((r) => setRows(r.items)), [apiBase]);
  useEffect(() => { void load(); }, [load]);
  const close = async (id: string) => { await apiCall(apiBase, `jobs/employer/jobs/${id}/close`, { method: "POST", body: {} }); await load(); };
  if (!rows) return <div aria-busy="true" className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />;
  return (
    <div>
      <Link href="/jobs/post" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-5 text-base font-semibold text-white">Post a vacancy</Link>
      {rows.length === 0 && <p className="mt-4 text-slate-700">You have not posted a vacancy yet.</p>}
      <ul role="list" className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-heading text-lg font-bold text-navy-shell">{r.title}</p>
            <p className="text-sm text-slate-700">{pounds(r.payPence)} / Hr | {r.status} | {r.applicants} applicant{r.applicants === 1 ? "" : "s"}</p>
            {r.removalReason && <p className="text-sm text-red-800">Removed: {r.removalReason}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>Applicants</button>
              {r.status === "ACTIVE" && <button type="button" className={btn} onClick={() => close(r.id)}>Close vacancy</button>}
            </div>
            {open === r.id && <Applicants apiBase={apiBase} jobId={r.id} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function EmployerManage({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to manage your vacancies">{() => <Body apiBase={apiBase} />}</HubGate>;
}
