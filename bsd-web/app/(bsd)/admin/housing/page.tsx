"use client";

import { useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";

// Housing admin (MOD-005): review queue with reports, the three admin-awarded badges, the deposit cap weeks and the
// council tax reference table. The API is bsd-api admin.housing.ts. Every action there is audited.

type Item = {
  id: string; slug: string; title: string; description: string; kind: string; term: string; status: string; rentPence: number; rentPeriod: string;
  postcode: string; hideFullAddress: boolean; contactMode: string; reportCount: number; createdAt: string; removalReason: string | null;
  owner: { id: string; name: string; email: string }; badges: { badge: string }[]; reports: { reason: string; note: string | null }[];
};
type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };
type TaxRow = { district: string; authority: string; band: string; monthlyPence: number | null; note: string | null };
const TABS = ["Queue", "Settings", "Council tax"] as const;
const BADGES = [["HOUSING_VERIFIED", "Housing Verified"], ["TRUSTED_PARTNER", "Trusted Housing Partner"], ["COMMUNITY_VERIFIED", "Community Verified"]] as const;
const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;
const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

function useAct(reload: () => Promise<void>) {
  const { api } = useSession();
  const [error, setError] = useState<unknown>(null);
  const act = async (path: string, method: string, body?: unknown) => {
    try { await api(path, { method, body }); setError(null); await reload(); } catch (e) { setError(e); }
  };
  return { error, act };
}

function Queue() {
  const [filter, setFilter] = useState("all");
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<Paged<Item>>(`/housing/queue?filter=${filter}&page=${pageNo}`);
  const a = useAct(reload);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {["all", "pending", "reported", "live"].map((f) => (
          <button key={f} type="button" onClick={() => { setFilter(f); setPageNo(1); }} className={pill(f === filter)}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
        ))}
      </div>
      <ErrorNote error={error ?? a.error} />
      <div className="space-y-3">
        {data?.items.map((l) => {
          const has = (b: string) => l.badges.some((x) => x.badge === b);
          return (
            <Card key={l.id}>
              <p className="text-sm text-slate-600">{l.status} · {l.kind} · {l.term} · {fmtDate(l.createdAt)} · {l.contactMode}</p>
              <p className="mt-1 font-semibold text-brand-navy">{l.title} · £{(l.rentPence / 100).toFixed(2)} {l.rentPeriod}</p>
              <p className="text-sm text-slate-600">{l.owner.name} · {l.owner.email} · {l.postcode}{l.hideFullAddress && " (hidden from the public)"}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{l.description}</p>
              {l.reports.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-amber-900">{l.reports.map((r, i) => <li key={i}>{r.reason}{r.note && ` (${r.note})`}</li>)}</ul>}
              <div className="mt-3 flex flex-wrap gap-2">
                {l.status === "PENDING" && <button type="button" onClick={() => a.act(`/housing/listings/${l.id}/approve`, "POST")} className={solid}>Approve</button>}
                {l.status === "REMOVED" && <button type="button" onClick={() => a.act(`/housing/listings/${l.id}/restore`, "POST")} className={ghost}>Restore</button>}
                {l.status !== "REMOVED" && <button type="button" className={ghost} onClick={() => { const reason = window.prompt("Reason shown to the member"); if (reason) void a.act(`/housing/listings/${l.id}/remove`, "POST", { reason }); }}>Remove</button>}
              </div>
              {l.status !== "REMOVED" && (
                <fieldset className="mt-3 flex flex-wrap gap-2">
                  <legend className="mb-1 text-sm font-medium">Badges (Resident Verified is automatic)</legend>
                  {BADGES.map(([b, label]) => (
                    <button key={b} type="button" aria-pressed={has(b)} onClick={() => a.act(`/housing/listings/${l.id}/badges`, "POST", { badge: b, on: !has(b) })} className={pill(has(b))}>{label}</button>
                  ))}
                </fieldset>
              )}
            </Card>
          );
        })}
        {data && data.items.length === 0 && <Card>Nothing waiting.</Card>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Settings() {
  const { data, error, reload } = useAdminData<{ depositCapWeeks: number }>("/housing/settings");
  const a = useAct(reload);
  const [weeks, setWeeks] = useState("");
  return (
    <Card title="Deposit cap">
      <ErrorNote error={error ?? a.error} />
      <p className="text-sm text-slate-700">Weeks of rent used by the deposit cap calculator. Now: {data?.depositCapWeeks ?? "..."}. Welsh rules differ from the guide figure of 5, so check with the client before changing.</p>
      <label className="mt-3 block text-sm font-medium">Weeks (1 to 52)
        <input className={`${inputClass.replace("text-sm", "text-base sm:text-sm")} min-h-11 max-w-[8rem]`} inputMode="numeric" value={weeks} onChange={(e) => setWeeks(e.target.value)} />
      </label>
      <button type="button" disabled={!/^\d{1,2}$/.test(weeks)} onClick={() => a.act("/housing/settings", "PUT", { depositCapWeeks: Number(weeks) })} className={`${solid} mt-3`}>Save</button>
    </Card>
  );
}

function CouncilTax() {
  const { data, error, reload } = useAdminData<{ rows: TaxRow[] }>("/housing/council-tax");
  const a = useAct(reload);
  const [f, setF] = useState({ district: "", authority: "Swansea Council", band: "B", monthly: "", note: "" });
  const field = `${inputClass.replace("text-sm", "text-base sm:text-sm")} min-h-11`;
  return (
    <div className="space-y-4">
      <Card title="Add or change a postcode area">
        <ErrorNote error={error ?? a.error} />
        <div className="grid gap-3 sm:grid-cols-5">
          <label className="text-sm font-medium">Area<input className={`${field} uppercase`} value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} placeholder="SA1" /></label>
          <label className="text-sm font-medium">Authority<input className={field} value={f.authority} onChange={(e) => setF({ ...f, authority: e.target.value })} /></label>
          <label className="text-sm font-medium">Band<select className={field} value={f.band} onChange={(e) => setF({ ...f, band: e.target.value })}>{"ABCDEFGH".split("").map((b) => <option key={b}>{b}</option>)}</select></label>
          <label className="text-sm font-medium">About £/month<input className={field} inputMode="decimal" value={f.monthly} onChange={(e) => setF({ ...f, monthly: e.target.value })} /></label>
          <label className="text-sm font-medium">Note<input className={field} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        </div>
        <button type="button" disabled={!f.district.trim()} className={`${solid} mt-3`}
          onClick={() => a.act(`/housing/council-tax/${encodeURIComponent(f.district.trim().toUpperCase())}`, "PUT", { authority: f.authority, band: f.band, monthlyPounds: f.monthly.trim() ? Number(f.monthly) : null, note: f.note.trim() || null })}>Save</button>
      </Card>
      <Card title="Reference table">
        {data?.rows.length === 0 && <p className="text-sm text-slate-700">Empty. Add the figures the client provides.</p>}
        <ul className="divide-y divide-slate-100">
          {data?.rows.map((r) => (
            <li key={r.district} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span><span className="font-semibold">{r.district}</span> · {r.authority} · Band {r.band}{r.monthlyPence !== null && ` · £${(r.monthlyPence / 100).toFixed(2)}/month`}{r.note && ` · ${r.note}`}</span>
              <button type="button" className={ghost} onClick={() => a.act(`/housing/council-tax/${encodeURIComponent(r.district)}`, "DELETE")}>Delete</button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function Page() {
  const { admin } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Queue");
  const isAdmin = atLeast(admin?.role, "ADMIN");
  const tabs = TABS.filter((t) => t === "Queue" || isAdmin);
  return (
    <div>
      <PageTitle sub="Review housing listings, award badges and edit the reference figures.">Housing</PageTitle>
      <div className="mb-4 flex gap-2">{tabs.map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={pill(t === tab)}>{t}</button>)}</div>
      {tab === "Queue" && <Queue />}
      {tab === "Settings" && isAdmin && <Settings />}
      {tab === "Council tax" && isAdmin && <CouncilTax />}
    </div>
  );
}
