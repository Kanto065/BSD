"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useSession } from "@/lib/admin-session";
import { CARE_CATEGORIES, HOUSEHOLD_SIZES, categoryLabel } from "@/lib/care";
import { Card, EmptyState, ErrorNote, PageTitle, Pager, SkeletonRows, buttonClass, fmtDate, inputClass, tableClass, tableWrapClass, theadClass, useAdminData } from "@/components/admin/ui";

// The Care vault (MOD-013). Safeguarding Lead and Super Admin see the masked ledger and can open one request at a time
// by entering their password again; the details are held in memory only and hidden after 60 seconds.
// A Coordinator sees ticket, outward code, package and status only.

const STATUSES = ["RECEIVED", "REVIEWED", "PACKED", "DISPATCHED", "DELIVERED", "CANCELLED"] as const;
const COORDINATOR_MAY = ["PACKED", "DISPATCHED"];
const SHOW_SECONDS = 60;

type Row = {
  id: string; ticket: string; sector: string; category: string; status: string;
  zone?: string; fullSector?: string; householdSize?: string; dietary?: string[]; contactMode?: string; contact?: string; createdAt?: string; scrubbed?: boolean;
};
type Opened = { ticket: string; name: string; phone: string; address: string; note: string | null };

const sizeLabel = (v?: string) => HOUSEHOLD_SIZES.find((h) => h.value === v)?.label ?? v ?? "";

export default function CareVaultPage() {
  const { api, admin } = useSession();
  const router = useRouter();
  const lead = admin?.role === "SAFEGUARDING_LEAD" || admin?.role === "SUPER_ADMIN";
  const allowed = lead || admin?.role === "COORDINATOR";
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [sector, setSector] = useState("");
  const [q, setQ] = useState("");
  const counts = useAdminData<{ pending: number; enRoute: number; deliveredMonth: number }>(allowed ? "/care/counts" : null);
  const [pageNo, setPageNo] = useState(1);
  const qs = new URLSearchParams({ page: String(pageNo), ...(status ? { status } : {}), ...(category ? { category } : {}), ...(sector.trim() ? { sector: sector.trim() } : {}), ...(q.trim() ? { q: q.trim() } : {}) });
  const { data, error, loading, reload } = useAdminData<{ items: Row[]; total: number }>(allowed ? `/care/requests?${qs}` : null);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const review = data?.items.find((r) => r.id === reviewId) ?? null; // read from the list so a status change shows at once
  const [actionError, setActionError] = useState<unknown>(null);

  if (!allowed) return <Card>You do not have permission to see this page.</Card>;

  async function setRowStatus(id: string, next: string) {
    setActionError(null);
    try {
      await api(`/care/requests/${id}/status`, { method: "PATCH", body: { status: next } });
      await Promise.all([reload(), counts.reload()]);
    } catch (e) {
      setActionError(e);
    }
  }

  // The dispatch form lists reviewed and packed requests, so a new one is marked reviewed first.
  async function dispatch(r: Row) {
    try {
      if (r.status === "RECEIVED") await api(`/care/requests/${r.id}/status`, { method: "PATCH", body: { status: "REVIEWED" } });
      router.push(`/admin/care/delivery#${r.id}`);
    } catch (e) {
      setActionError(e);
    }
  }

  const options = lead ? STATUSES : COORDINATOR_MAY;
  return (
    <>
      <p className="mb-3 text-sm"><a href="/admin/care/delivery" className="font-semibold text-brand-navy underline">Delivery, sponsor pledges and gratitude notes</a></p>
      <PageTitle sub={lead ? "Contact details are masked. Open a request with your password to see the personal details for 60 seconds." : "You can see the ticket, postcode area, package and status. Personal details are not available to your role."}>
        Community Care vault
      </PageTitle>
      {counts.data && (
        <dl className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {([["Pending Requests", counts.data.pending, "RECEIVED"], ["En Route", counts.data.enRoute, "DISPATCHED"], ["Delivered (Month)", counts.data.deliveredMonth, "DELIVERED"]] as const).map(([l, n, s]) => (
            <div key={l} className="rounded-xl border border-slate-200 bg-white p-4">
              <dt className="text-sm text-slate-600">{l}</dt>
              <dd className="flex items-baseline justify-between"><span className="text-2xl font-bold tabular-nums text-brand-navy">{n}</span><button type="button" className="min-h-11 text-sm font-semibold text-brand-navy underline" onClick={() => { setStatus(s); setPageNo(1); }}>Show</button></dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <label className="text-sm font-semibold text-slate-700">Search Ticket/Postcode
          <input value={q} onChange={(e) => { setQ(e.target.value); setPageNo(1); }} placeholder="#HD-104" className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPageNo(1); }} className={inputClass}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Package
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPageNo(1); }} className={inputClass}>
            <option value="">All packages</option>
            {CARE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Postcode area (for example SA1)
          <input value={sector} onChange={(e) => { setSector(e.target.value); setPageNo(1); }} className={inputClass} />
        </label>
      </div>
      <ErrorNote error={error ?? actionError} />
      <div className={tableWrapClass}>
        <table className={tableClass}>
          <thead className={theadClass}>
            <tr>
              <th className="px-4 py-3">Ticket</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Package</th>
              {lead && <><th className="px-4 py-3">Household</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Received</th></>}
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && <SkeletonRows cols={lead ? 8 : 5} />}
            {data?.items.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{r.ticket}</td>
                <td className="px-4 py-3">{lead ? r.fullSector : r.sector}</td>
                <td className="px-4 py-3">{categoryLabel(r.category)}</td>
                {lead && <><td className="px-4 py-3">{sizeLabel(r.householdSize)}</td><td className="px-4 py-3 font-mono text-xs">{r.contact}</td><td className="px-4 py-3">{fmtDate(r.createdAt)}</td></>}
                <td className="px-4 py-3">
                  <label className="sr-only" htmlFor={`st-${r.id}`}>Status of {r.ticket}</label>
                  <select id={`st-${r.id}`} value={r.status} onChange={(e) => void setRowStatus(r.id, e.target.value)} className={`${inputClass} mt-0 min-h-[44px]`}>
                    {!options.includes(r.status as never) && <option value={r.status} disabled>{r.status.charAt(0) + r.status.slice(1).toLowerCase()}</option>}
                    {options.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  {lead && !r.scrubbed && <button type="button" onClick={() => setReviewId(r.id)} className={`${buttonClass} min-h-[44px] border border-slate-300 bg-white text-brand-navy hover:bg-slate-50`}>Review</button>}
                  {lead && !r.scrubbed && ["RECEIVED", "REVIEWED", "PACKED"].includes(r.status) && <button type="button" onClick={() => void dispatch(r)} className={`${buttonClass} ml-2 min-h-[44px] bg-brand-navy text-white`}>Approve &amp; Dispatch</button>}
                  {lead && r.scrubbed && <span className="text-xs text-slate-600">Details removed</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.items.length === 0 && <EmptyState title="No requests match">Try clearing a filter.</EmptyState>}
      </div>
      {data && <Pager page={pageNo} total={data.total} pageSize={25} onPage={setPageNo} />}
      {review && <ReviewModal row={review} onClose={() => setReviewId(null)} onStatus={(s) => setRowStatus(review.id, s)} />}
    </>
  );
}

function ReviewModal({ row, onClose, onStatus }: { row: Row; onClose: () => void; onStatus: (s: string) => Promise<void> }) {
  const { api } = useSession();
  const dlg = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [opened, setOpened] = useState<Opened | null>(null);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dlg.current?.showModal(); }, []);
  // Count down once the details are open, then drop them from memory.
  useEffect(() => {
    if (!opened) return;
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [opened]);
  useEffect(() => {
    if (opened && left <= 0) setOpened(null);
  }, [left, opened]);

  async function decrypt(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await api<Opened & { showForSeconds: number }>(`/care/requests/${row.id}/decrypt`, { method: "POST", body: { password } });
      setOpened(r);
      setLeft(r.showForSeconds || SHOW_SECONDS);
    } catch (err) {
      setError(err);
    }
    setPassword(""); // never kept after the call
    setBusy(false);
  }

  return (
    <dialog ref={dlg} onClose={() => { setOpened(null); onClose(); }} aria-labelledby="rv-title" className="w-[min(32rem,calc(100vw-2rem))] rounded-xl p-0 backdrop:bg-slate-900/50">
      <div className="space-y-4 p-5">
        <h2 id="rv-title" className="text-lg font-bold text-brand-navy">{row.ticket}: {categoryLabel(row.category)}</h2>
        <p className="text-sm text-slate-700">{row.fullSector}, {sizeLabel(row.householdSize)}{row.dietary && row.dietary.length > 0 ? `, ${row.dietary.join(", ").toLowerCase()}` : ""}</p>
        <ErrorNote error={error} />
        {opened ? (
          <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-900"><ShieldAlert className="h-4 w-4" aria-hidden="true" />Visible for {left} more seconds, then hidden</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="font-semibold text-slate-700">Name</dt><dd>{opened.name}</dd></div>
              <div><dt className="font-semibold text-slate-700">Phone</dt><dd>{opened.phone}</dd></div>
              <div><dt className="font-semibold text-slate-700">Address</dt><dd className="whitespace-pre-line">{opened.address}</dd></div>
              {opened.note && <div><dt className="font-semibold text-slate-700">Note</dt><dd>{opened.note}</dd></div>}
            </dl>
            <button type="button" onClick={() => setOpened(null)} className={`${buttonClass} mt-3 min-h-[44px] border border-slate-300 bg-white`}>Hide now</button>
          </div>
        ) : (
          <form onSubmit={decrypt} className="space-y-3">
            <label className="block text-sm font-semibold text-slate-700">Enter your password to open the personal details
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className={inputClass} />
            </label>
            <button type="submit" disabled={busy || !password} className={`${buttonClass} min-h-[44px] bg-brand-navy text-white`}>{busy ? "Opening..." : "Open details"}</button>
          </form>
        )}
        <label className="block text-sm font-semibold text-slate-700">Status
          <select value={row.status} onChange={(e) => void onStatus(e.target.value)} className={inputClass}>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => dlg.current?.close()} className={`${buttonClass} min-h-[44px] w-full border border-slate-300 bg-white text-brand-navy`}>Close</button>
      </div>
    </dialog>
  );
}
