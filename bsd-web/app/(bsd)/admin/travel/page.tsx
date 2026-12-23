"use client";

import { useEffect, useState } from "react";
import ContentManager from "@/components/admin/ContentManager";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";

// Travel (MOD-010): ride moderation, the coach and train timetable table, and the mileage rate. API: travel.routes.ts.

type Ride = { id: string; ref: string; inbound?: boolean; originZone: string; destinationName: string; departureAt: string; totalSeats: number; seatsAvailable: number; capPence: number; askedPence: number; status: string; hideReason: string | null; createdAt: string; driver: { name: string; email: string } };
type Paged = { items: Ride[]; total: number; page: number; pageSize: number };
const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;
const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;
const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;

function Rides() {
  const { api } = useSession();
  const [filter, setFilter] = useState("active");
  const [pageNo, setPageNo] = useState(1);
  const [err, setErr] = useState<unknown>(null);
  const { data, error, reload } = useAdminData<Paged>(`/travel/rides?filter=${filter}&page=${pageNo}`);
  async function act(id: string, name: string, body?: object) {
    try { await api(`/travel/rides/${id}/${name}`, { method: "POST", body: body ?? {} }); setErr(null); await reload(); } catch (e) { setErr(e); }
  }
  return (
    <div>
      <div className="mb-4 flex gap-2">{["active", "hidden", "all"].map((f) => <button key={f} type="button" className={pill(f === filter)} onClick={() => { setFilter(f); setPageNo(1); }}>{f}</button>)}</div>
      <ErrorNote error={error ?? err} />
      <div className="space-y-3">
        {data?.items.map((r) => (
          <Card key={r.id}>
            <p className="text-sm text-slate-600">{r.status} · {r.ref} · posted {fmtDate(r.createdAt)}</p>
            <p className="font-semibold text-brand-navy">{(r.inbound ? [r.destinationName, r.originZone] : [r.originZone, r.destinationName]).join(" to ")} · {fmtDate(r.departureAt)}</p>
            <p className="text-sm text-slate-600">{r.driver.name} · {r.driver.email} · seats {r.seatsAvailable}/{r.totalSeats} · asks {gbp(r.askedPence)} (cap {gbp(r.capPence)})</p>
            {r.hideReason && <p className="text-sm font-medium text-red-800">Reason: {r.hideReason}</p>}
            <div className="mt-2">
              {r.status === "ACTIVE" && <button type="button" className={ghost} onClick={() => { const reason = window.prompt("Why is this ride taken down? The driver sees this."); if (reason) void act(r.id, "hide", { reason }); }}>Take down</button>}
              {r.status === "HIDDEN" && <button type="button" className={solid} onClick={() => void act(r.id, "restore")}>Restore</button>}
            </div>
          </Card>
        ))}
        {data && data.items.length === 0 && <Card>Nothing here.</Card>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Settings() {
  const { api, admin } = useSession();
  const { data, error, reload } = useAdminData<{ ratePencePerMile: number; nvrVerified: string; nvrFeeNote: string }>("/travel/settings");
  const [f, setF] = useState<{ ratePencePerMile: number; nvrVerified: string; nvrFeeNote: string } | null>(null);
  const [msg, setMsg] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (data && !f) setF(data); }, [data, f]);
  if (!atLeast(admin?.role, "ADMIN")) return <p className="text-sm text-slate-700">Only an Admin can change these settings.</p>;
  if (!f) return <ErrorNote error={error} />;
  return (
    <Card>
      <p className="mb-3 max-w-[70ch] text-sm text-slate-700">The ride cost cap is (miles x rate + tolls) / seats. The client document says 45p a mile; change it here if the rate changes. The NVR date and fee note appear on the public Bangladesh guide (CLIENT-REVIEW until the client confirms them).</p>
      <ErrorNote error={msg} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold">Pence per mile<input type="number" min={1} value={f.ratePencePerMile} onChange={(e) => setF({ ...f, ratePencePerMile: Number(e.target.value) })} className={inputClass} /></label>
        <label className="text-xs font-semibold">NVR guidance last verified<input value={f.nvrVerified} onChange={(e) => setF({ ...f, nvrVerified: e.target.value })} className={inputClass} /></label>
        <label className="text-xs font-semibold sm:col-span-2">NVR fee note<textarea rows={3} value={f.nvrFeeNote} onChange={(e) => setF({ ...f, nvrFeeNote: e.target.value })} className={inputClass} /></label>
      </div>
      <button type="button" className={`${solid} mt-3`} onClick={async () => { try { await api("/travel/settings", { method: "PUT", body: f }); setMsg(null); setSaved(true); await reload(); } catch (e) { setMsg(e); setSaved(false); } }}>Save</button>
      {saved && <p role="status" className="mt-2 text-sm text-emerald-800">Saved.</p>}
    </Card>
  );
}

export default function Page() {
  const [tab, setTab] = useState<"rides" | "routes" | "settings">("rides");
  return (
    <div>
      <PageTitle sub="Rides are cost sharing only. Take down anything that looks like a paid service.">Travel</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["rides", "routes", "settings"] as const).map((t) => <button key={t} type="button" className={pill(t === tab)} onClick={() => setTab(t)}>{t === "routes" ? "Coach and train table" : t[0]!.toUpperCase() + t.slice(1)}</button>)}
      </div>
      {tab === "rides" && <Rides />}
      {tab === "routes" && (
        <ContentManager path="/travel/routes" title={(r) => `${r.mode} ${r.operator} ${r.service}: ${r.origin} to ${r.destination}`} fields={[
          { key: "mode", label: "Mode", type: "select", options: ["COACH", "TRAIN"] }, { key: "operator", label: "Operator" }, { key: "service", label: "Service" },
          { key: "origin", label: "From" }, { key: "destination", label: "To" }, { key: "departures", label: "Departures", hint: "06:15, 08:30" },
          { key: "durationMin", label: "Minutes", type: "number" }, { key: "farePence", label: "Full fare in pounds", type: "number", pounds: true, nullable: true },
          { key: "bookUrl", label: "Booking link", hint: "https://" }, { key: "note", label: "Note", type: "textarea" }, { key: "sortOrder", label: "Order", type: "number" }, { key: "active", label: "Shown", type: "checkbox" },
        ]} />
      )}
      {tab === "settings" && <Settings />}
    </div>
  );
}
