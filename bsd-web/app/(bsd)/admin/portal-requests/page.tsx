"use client";

import { useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";
import { MENTOR_OPTIONS, PACK_OPTIONS } from "@/lib/portal";

// MOD-004 queues. Mentors and welcome packs are matched by hand: set the status, write who is helping, add a note.

type Req = {
  id: string; area: string; status: string; assignedTo?: string | null; adminNote: string | null; note: string | null; createdAt: string;
  kind?: string; arrivalMonth?: string | null; cohort?: number;
  help?: string[]; items?: string[]; householdSize?: number; arrivalDate?: string | null; language?: string | null;
  matches?: { id: string; language: string | null; user: { name: string; email: string } }[];
  user: { name: string; email: string; phone: string | null; postcode: string };
};
const STATUSES = ["NEW", "ASSIGNED", "COMPLETED", "DECLINED"] as const;
const input = inputClass.replace("text-sm", "text-base sm:text-sm") + " min-h-11";
const label = (opts: readonly { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label ?? v;

export default function PortalRequestsPage() {
  const { api, admin } = useSession();
  const allowed = atLeast(admin?.role, "MODERATOR");
  const [kind, setKind] = useState<"mentor" | "pack" | "extra">("mentor");
  const [status, setStatus] = useState<"" | (typeof STATUSES)[number]>("NEW");
  const [pageNo, setPageNo] = useState(1);
  const path = kind === "mentor" ? "mentor-requests" : kind === "pack" ? "welcome-pack-requests" : "extra-requests";
  const { data, error, reload } = useAdminData<{ items: Req[]; total: number; pageSize: number }>(allowed ? `/portal/${path}?page=${pageNo}${status ? `&status=${status}` : ""}` : null);
  const [edits, setEdits] = useState<Record<string, { status: string; assignedTo: string; adminNote: string }>>({});
  const [err, setErr] = useState<unknown>(null);

  if (!allowed) return <Card>You do not have permission to see this page.</Card>;

  const draft = (r: Req) => edits[r.id] ?? { status: r.status, assignedTo: r.assignedTo ?? "", adminNote: r.adminNote ?? "" };
  const patch = (r: Req, k: string, v: string) => setEdits({ ...edits, [r.id]: { ...draft(r), [k]: v } });

  async function save(r: Req) {
    setErr(null);
    const d = draft(r);
    try {
      await api(`/portal/${path}/${r.id}`, { method: "PATCH", body: { status: d.status, adminNote: d.adminNote, ...(kind === "mentor" ? { assignedTo: d.assignedTo } : {}) } });
      setEdits(({ [r.id]: _x, ...rest }) => rest);
      window.dispatchEvent(new Event("portal-counts-changed"));
      await reload();
    } catch (e) {
      setErr(e);
    }
  }

  const tab = (active: boolean) => `${buttonClass} min-h-11 ${active ? "bg-brand-navy text-white" : "border border-slate-300 bg-white text-brand-navy hover:bg-slate-50"}`;

  return (
    <div>
      <PageTitle sub="Requests are matched by hand. Nothing is assigned automatically.">Portal requests</PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={kind === "mentor"} className={tab(kind === "mentor")} onClick={() => { setKind("mentor"); setPageNo(1); }}>Mentor requests</button>
        <button type="button" aria-pressed={kind === "extra"} className={tab(kind === "extra")} onClick={() => { setKind("extra"); setPageNo(1); }}>Family meals and buddies</button>
        <button type="button" aria-pressed={kind === "pack"} className={tab(kind === "pack")} onClick={() => { setKind("pack"); setPageNo(1); }}>Welcome packs</button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["NEW", ""] as const).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} className={tab(status === s)} onClick={() => { setStatus(s); setPageNo(1); }}>{s ? "New" : "All"}</button>
        ))}
      </div>
      <ErrorNote error={error ?? err} />
      <div className="space-y-4">
        {data?.items.map((r) => {
          const d = draft(r);
          return (
            <Card key={r.id}>
              <p className="font-semibold text-brand-navy">{r.user.name} <span className="font-normal text-slate-600">({r.area})</span></p>
              <p className="break-words text-sm text-slate-700">{r.user.email}{r.user.phone ? ` · ${r.user.phone}` : ""} · Home postcode {r.user.postcode}</p>
              <p className="mt-2 text-sm text-slate-800">
                {kind === "extra" ? (r.kind === "HOST_MEAL" ? "Family meal" : `Arrival Buddy, arrival month ${r.arrivalMonth ?? ""}, ${r.cohort ?? 0} other open request(s) from ${r.area} that month`) : kind === "mentor" ? (r.help ?? []).map((h) => label(MENTOR_OPTIONS, h)).join(", ") : (r.items ?? []).map((h) => label(PACK_OPTIONS, h)).join(", ")}
                {kind === "pack" && r.householdSize ? ` · ${r.householdSize} people` : ""}
                {kind === "mentor" && r.arrivalDate ? ` · arriving ${fmtDate(r.arrivalDate).split(",")[0]}` : ""}
                {kind === "mentor" && r.language ? ` · ${r.language}` : ""}
              </p>
              {r.note && <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">Note: {r.note}</p>}
              {kind === "extra" && r.kind !== "HOST_MEAL" && (r.matches?.length ?? 0) > 0 && (
                <div className="mt-2 text-sm text-slate-800">
                  <p className="font-semibold">Possible buddies, same month and area</p>
                  <ul className="list-disc pl-5">{r.matches!.map((m) => <li key={m.id} className="break-words">{m.user.name}, {m.user.email}{m.language ? `, ${m.language}` : ""}</li>)}</ul>
                </div>
              )}
              <p className="mt-1 text-xs text-slate-500">Received {fmtDate(r.createdAt)}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`s-${r.id}`} className="text-sm font-semibold text-slate-800">Status</label>
                  <select id={`s-${r.id}`} value={d.status} onChange={(e) => patch(r, "status", e.target.value)} className={input}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                {kind === "mentor" && (
                  <div>
                    <label htmlFor={`a-${r.id}`} className="text-sm font-semibold text-slate-800">Volunteer helping (their BayConnect email adds 10 points when completed)</label>
                    <input id={`a-${r.id}`} value={d.assignedTo} maxLength={120} onChange={(e) => patch(r, "assignedTo", e.target.value)} className={input} />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label htmlFor={`n-${r.id}`} className="text-sm font-semibold text-slate-800">Team note</label>
                  <input id={`n-${r.id}`} value={d.adminNote} maxLength={500} onChange={(e) => patch(r, "adminNote", e.target.value)} className={input} />
                </div>
              </div>
              <button type="button" onClick={() => void save(r)} className={`${buttonClass} mt-3 min-h-11 bg-brand-navy text-white`}>Save</button>
            </Card>
          );
        })}
        {data && data.items.length === 0 && <Card>No requests here.</Card>}
      </div>
      {data && <Pager page={pageNo} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}
