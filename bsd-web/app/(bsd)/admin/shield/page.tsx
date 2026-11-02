"use client";

import { useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, inputClass, useAdminData } from "@/components/admin/ui";
import PrivacyHoursFields, { type PrivacyHours } from "@/components/shield/PrivacyHoursFields";
import { hoursPayload } from "@/lib/directory-actions";

// Privacy Shield and Directory model, admin side (MODERATOR and above). A business: communication mode, structure,
// languages and weekly hours. A Marketplace listing: contact mode only (view and override). Every save is audited.

type Biz = { id: string; name: string; slug: string; status: string; hasOwner: boolean; communicationMode: PrivacyHours["communicationMode"]; structure: string | null; languages: string[]; hours: Record<string, { open: string; close: string } | null> | null };
type Mkt = { id: string; title: string; slug: string; status: string; contactMode: PrivacyHours["communicationMode"]; owner: { name: string } };
type List<T> = { items: T[]; total: number; pageSize: number };

const input = inputClass.replace("text-sm", "text-base sm:text-sm") + " min-h-11";
const MODE: Record<string, string> = { COMMERCIAL_PUBLIC: "Commercial Public", PRIVACY_SECURE: "Privacy First / Secure" };

export default function ShieldAdminPage() {
  const { api, admin } = useSession();
  const allowed = atLeast(admin?.role, "MODERATOR");
  const [tab, setTab] = useState<"biz" | "market">("biz");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");
  const [pageNo, setPageNo] = useState(1);
  const qs = `page=${pageNo}${applied ? `&q=${encodeURIComponent(applied)}` : ""}`;
  const biz = useAdminData<List<Biz>>(allowed && tab === "biz" ? `/shield/businesses?${qs}` : null);
  const mkt = useAdminData<List<Mkt>>(allowed && tab === "market" ? `/shield/market?${qs}` : null);
  const [editing, setEditing] = useState<string | null>(null);
  const [pv, setPv] = useState<PrivacyHours | null>(null);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (!allowed) return <Card>You do not have permission to see this page.</Card>;

  function edit(b: Biz) {
    setEditing(b.id);
    setNote("");
    setPv({ communicationMode: b.communicationMode, structure: b.structure ?? "", languages: b.languages, hours: Object.fromEntries(Object.entries(b.hours ?? {}).filter(([, v]) => v).map(([k, v]) => [k, v as { open: string; close: string }])) });
  }

  async function run(path: string, body: object, done: string, reload: () => Promise<unknown>) {
    setBusy(true);
    setErr(null);
    try {
      await api(path, { method: "PATCH", body });
      setNote(done);
      setEditing(null);
      await reload();
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  }

  const tabClass = (on: boolean) => `${buttonClass} min-h-11 ${on ? "bg-brand-navy text-white" : "border border-slate-300 bg-white text-brand-navy hover:bg-slate-50"}`;
  const switchTab = (t: "biz" | "market") => { setTab(t); setPageNo(1); setEditing(null); setNote(""); };
  const data = tab === "biz" ? biz : mkt;

  return (
    <div>
      <PageTitle sub="Communication mode, structure, languages and hours for businesses, and the contact mode of Marketplace listings. Changes are audited.">Privacy Shield</PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={tab === "biz"} className={tabClass(tab === "biz")} onClick={() => switchTab("biz")}>Directory businesses</button>
        <button type="button" aria-pressed={tab === "market"} className={tabClass(tab === "market")} onClick={() => switchTab("market")}>Marketplace listings</button>
      </div>
      <form className="mb-4 flex gap-2" role="search" onSubmit={(e) => { e.preventDefault(); setApplied(q.trim()); setPageNo(1); }}>
        <label htmlFor="shield-q" className="sr-only">Search by name</label>
        <input id="shield-q" type="search" className={`${input} mt-0`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name" />
        <button type="submit" className={`${buttonClass} min-h-11 border border-slate-300 bg-white`}>Find</button>
      </form>
      {note && <p role="status" className="mb-3 text-sm font-semibold text-green-700">{note}</p>}
      <ErrorNote error={data.error ?? err} />
      <div className="space-y-4">
        {tab === "biz" && biz.data?.items.map((b) => (
          <Card key={b.id}>
            <p className="font-semibold text-brand-navy">{b.name} <span className="text-sm font-normal text-slate-600">({b.status.toLowerCase()}{b.hasOwner ? "" : ", no owner account"})</span></p>
            <p className="text-sm text-slate-700">{MODE[b.communicationMode]}{b.structure ? ` · ${b.structure}` : ""}{b.languages.length ? ` · ${b.languages.join(", ")}` : ""}{b.hours ? " · hours set" : " · no hours"}</p>
            {editing === b.id && pv ? (
              <div className="mt-4">
                <PrivacyHoursFields value={pv} onChange={(patch) => setPv({ ...pv, ...patch })} />
                <div className="mt-4 flex gap-2">
                  <button type="button" disabled={busy} className={`${buttonClass} min-h-11 bg-brand-navy text-white`} onClick={() => void run(`/shield/businesses/${b.id}`, { communicationMode: pv.communicationMode, structure: pv.structure || null, languages: pv.languages, hoursJson: hoursPayload(pv.hours) }, "Saved.", biz.reload)}>{busy ? "Saving..." : "Save"}</button>
                  <button type="button" className={`${buttonClass} min-h-11 border border-slate-300 bg-white`} onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <button type="button" className={`${buttonClass} mt-3 min-h-11 border border-slate-300 bg-white`} onClick={() => edit(b)}>Edit</button>
            )}
          </Card>
        ))}
        {tab === "market" && mkt.data?.items.map((m) => (
          <Card key={m.id}>
            <p className="font-semibold text-brand-navy">{m.title} <span className="text-sm font-normal text-slate-600">({m.status.toLowerCase()}, {m.owner.name})</span></p>
            <label htmlFor={`m-${m.id}`} className="mt-2 block text-sm font-semibold text-slate-800">Contact mode</label>
            <select id={`m-${m.id}`} className={input} value={m.contactMode} disabled={busy} onChange={(e) => void run(`/shield/market/${m.id}`, { contactMode: e.target.value }, "Contact mode changed.", mkt.reload)}>
              {Object.entries(MODE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Card>
        ))}
        {data.data && data.data.items.length === 0 && <Card>Nothing here.</Card>}
      </div>
      {data.data && <Pager page={pageNo} total={data.data.total} pageSize={data.data.pageSize} onPage={setPageNo} />}
    </div>
  );
}
