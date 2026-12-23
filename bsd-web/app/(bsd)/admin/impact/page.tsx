"use client";

import { useEffect, useState } from "react";
import ContentManager from "@/components/admin/ContentManager";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";

// Impact & Volunteer Hub (MOD-011): tasks and their QR posters, hour claims, references and the Time Bank posts. API: impact.routes.ts.

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };
type Claim = { id: string; status: string; source: string; minutes: number; note: string | null; endedAt: string | null; createdAt: string; user: { name: string; email: string }; opportunity: { title: string } | null };
type Ref = { id: string; code: string; tier: string; minutes: number; issuedAt: string; revokedAt: string | null; user: { name: string; email: string } };
type Post = { id: string; kind: string; title: string; description: string; status: string; user: { name: string; email: string } };
const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;
const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

function useDo(reload: () => Promise<void>) {
  const { api } = useSession();
  const [err, setErr] = useState<unknown>(null);
  return { err, run: async (path: string, body?: object) => { try { await api(path, { method: "POST", body: body ?? {} }); setErr(null); await reload(); } catch (e) { setErr(e); } } };
}

function Claims() {
  const [filter, setFilter] = useState("pending");
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<Paged<Claim>>(`/impact/logs?filter=${filter}&page=${pageNo}`);
  const d = useDo(reload);
  return (
    <div>
      <div className="mb-4 flex gap-2">{["pending", "approved", "rejected"].map((f) => <button key={f} type="button" className={pill(f === filter)} onClick={() => { setFilter(f); setPageNo(1); }}>{f}</button>)}</div>
      <ErrorNote error={error ?? d.err} />
      <div className="space-y-3">
        {data?.items.map((c) => (
          <Card key={c.id}>
            <p className="text-sm text-slate-600">{c.status} · {c.source} · {fmtDate(c.createdAt)}</p>
            <p className="font-semibold text-brand-navy">{c.user.name} · {(c.minutes / 60).toFixed(1)} h · {c.opportunity?.title ?? "No task"}</p>
            <p className="text-sm text-slate-600">{c.user.email}{c.note ? ` · ${c.note}` : ""}</p>
            {c.status === "PENDING" && (
              <div className="mt-2 flex gap-2">
                <button type="button" className={solid} onClick={() => void d.run(`/impact/logs/${c.id}/approve`)}>Approve</button>
                <button type="button" className={ghost} onClick={() => { const reason = window.prompt("Reason shown to the volunteer"); if (reason) void d.run(`/impact/logs/${c.id}/reject`, { reason }); }}>Decline</button>
              </div>
            )}
          </Card>
        ))}
        {data && data.items.length === 0 && <Card>Nothing here.</Card>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Refs() {
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<Paged<Ref>>(`/impact/references?page=${pageNo}`);
  const d = useDo(reload);
  return (
    <div>
      <ErrorNote error={error ?? d.err} />
      <div className="space-y-3">
        {data?.items.map((r) => (
          <Card key={r.id}>
            <p className="font-semibold text-brand-navy">{r.code} · {r.tier} · {(r.minutes / 60).toFixed(1)} h</p>
            <p className="text-sm text-slate-600">{r.user.name} · {r.user.email} · issued {fmtDate(r.issuedAt)}{r.revokedAt ? ` · revoked ${fmtDate(r.revokedAt)}` : ""}</p>
            {!r.revokedAt && <button type="button" className={`${ghost} mt-2`} onClick={() => { const reason = window.prompt("Why is this withdrawn?"); if (reason) void d.run(`/impact/references/${r.id}/revoke`, { reason }); }}>Revoke</button>}
          </Card>
        ))}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Posts() {
  const { data, error, reload } = useAdminData<{ items: Post[] }>("/impact/skills");
  const d = useDo(reload);
  return (
    <div>
      <ErrorNote error={error ?? d.err} />
      <div className="space-y-3">
        {data?.items.map((p) => (
          <Card key={p.id}>
            <p className="text-sm text-slate-600">{p.status} · {p.kind} · {p.user.name} · {p.user.email}</p>
            <p className="font-semibold text-brand-navy">{p.title}</p>
            <p className="text-sm text-slate-700">{p.description}</p>
            {p.status !== "HIDDEN" && <button type="button" className={`${ghost} mt-2`} onClick={() => void d.run(`/impact/skills/${p.id}/hide`)}>Hide</button>}
          </Card>
        ))}
      </div>
    </div>
  );
}

function Settings() {
  const { api, admin } = useSession();
  const { data, error } = useAdminData<{ starterCredits: number }>("/impact/settings");
  const [n, setN] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (data && n === null) setN(data.starterCredits); }, [data, n]);
  if (!atLeast(admin?.role, "ADMIN")) return <p className="text-sm text-slate-700">Only an Admin can change these settings.</p>;
  return (
    <Card>
      <ErrorNote error={error} />
      <p className="mb-3 max-w-[70ch] text-sm text-slate-700">Time Bank credits every member starts with. CLIENT-REVIEW: the document does not say how a new member earns a first credit.</p>
      <label className="text-xs font-semibold">Starter credits<input type="number" min={0} max={20} value={n ?? 0} onChange={(e) => setN(Number(e.target.value))} className={`${inputClass} max-w-[8rem]`} /></label>
      <button type="button" className={`${solid} mt-3 block`} onClick={async () => { await api("/impact/settings", { method: "PUT", body: { starterCredits: n } }); setSaved(true); }}>Save</button>
      {saved && <p role="status" className="mt-2 text-sm text-emerald-800">Saved.</p>}
    </Card>
  );
}

export default function Page() {
  const { api } = useSession();
  const [tab, setTab] = useState<"tasks" | "claims" | "refs" | "posts" | "settings">("claims");
  const [rotated, setRotated] = useState("");
  return (
    <div>
      <PageTitle sub="Hours count only when a QR scan or an admin approves them. Print each task's check-in link as a QR poster and rotate it if a photo of it spreads.">Impact</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {([["claims", "Hour claims"], ["tasks", "Tasks"], ["refs", "References"], ["posts", "Time Bank posts"], ["settings", "Settings"]] as const).map(([k, l]) => <button key={k} type="button" className={pill(k === tab)} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "claims" && <Claims />}
      {tab === "refs" && <Refs />}
      {tab === "posts" && <Posts />}
      {tab === "settings" && <Settings />}
      {tab === "tasks" && (
        <>
          {rotated && <p role="status" className="mb-3 text-sm text-emerald-800">New check-in code: {rotated}. Reprint the poster.</p>}
          <ContentManager path="/impact/opportunities" title={(r) => `${r.title} · ${r.zone} · ${r.open ? "open" : "closed"} · QR link: /volunteer/checkin?t=${r.qrToken}`}
            extra={(r, reload) => <button type="button" className={ghost} onClick={async () => { const x = await api<{ qrToken: string }>(`/impact/opportunities/${r.id}/rotate`, { method: "POST", body: {} }); setRotated(x.qrToken); await reload(); }}>Rotate QR</button>}
            fields={[
              { key: "title", label: "Title" }, { key: "pathway", label: "Pathway", type: "select", options: ["COMMUNITY", "DIGITAL", "CARE", "STUDENT"] },
              { key: "role", label: "Role", type: "select", options: ["logistics", "dropin", "digital", "mentor", "survey", "care"] }, { key: "zone", label: "Zone", hint: "SA1" },
              { key: "organisation", label: "Organisation" }, { key: "creditMinutes", label: "Credit in minutes", type: "number" }, { key: "task", label: "Task", type: "textarea" },
              { key: "requirements", label: "Requirements" }, { key: "microTask", label: "30 minute micro task", type: "checkbox" }, { key: "fieldTask", label: "Field task (counts for the UKVI lock)", type: "checkbox" },
              { key: "buddy", label: "Buddy friendly", type: "checkbox" }, { key: "open", label: "Open", type: "checkbox" },
              { key: "lat", label: "Latitude", type: "number", nullable: true, hint: "Optional. With both filled in, volunteers can check in by location within 200 m, and you approve the hours" },
              { key: "lng", label: "Longitude", type: "number", nullable: true, hint: "Optional, for example -3.9404" },
            ]} />
        </>
      )}
    </div>
  );
}
