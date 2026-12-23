"use client";

import { useState } from "react";
import { useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";

// Community Care delivery and community side: blind dispatch (leads), delivery jobs, sponsor packs and pledges, gratitude notes.
// The API is bsd-api care.extras.admin.ts. The map pin typed here is sealed at once and never shown again to an admin.

const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;

type Req = { id: string; ticket: string; sector: string; category: string; status: string };
type Job = { id: string; ticket: string; sector: string; category: string; status: string; windowStart: string | null; windowEnd: string | null; hasProof: boolean };

export default function Page() {
  const { api, admin } = useSession();
  const lead = admin?.role === "SAFEGUARDING_LEAD" || admin?.role === "SUPER_ADMIN";
  const allowed = lead || admin?.role === "COORDINATOR";
  const reqs = useAdminData<{ items: Req[] }>(lead ? "/care/requests?status=PACKED" : null);
  const reqs2 = useAdminData<{ items: Req[] }>(lead ? "/care/requests?status=REVIEWED" : null);
  const jobs = useAdminData<{ items: Job[] }>(allowed ? "/care/jobs" : null);
  const notes = useAdminData<{ items: { id: string; message: string; badge: string | null; packageName: string | null }[] }>(lead ? "/care/gratitude" : null);
  const pledges = useAdminData<{ items: { id: string; quantity: number; confirmed: boolean; createdAt: string; pack: { title: string; pricePence: number }; user: { name: string; email: string } | null }[] }>(lead ? "/care/pledges" : null);
  const packs = useAdminData<{ items: { id: string; category: string; title: string; pricePence: number; target: number; active: boolean; sortOrder: number }[] }>(lead ? "/care/packs" : null);
  const chats = useAdminData<{ items: { id: string; language: string; bestTime: string; createdAt: string; user: { name: string; email: string } }[] }>(lead ? "/care/listening" : null);
  const [err, setErr] = useState<unknown>(null);
  const [form, setForm] = useState<Record<string, { email: string; start: string; end: string; lat: string; lng: string }>>({});
  if (!allowed) return <Card>You do not have permission to see this page.</Card>;

  async function run(path: string, method: string, body: unknown, reloads: (() => Promise<void>)[]) {
    try {
      await api(path, { method, body });
      setErr(null);
      await Promise.all(reloads.map((r) => r()));
    } catch (e) {
      setErr(e);
    }
  }
  const reloadReqs = async () => { await Promise.all([reqs.reload(), reqs2.reload(), jobs.reload()]); };
  const ready = [...(reqs.data?.items ?? []), ...(reqs2.data?.items ?? [])];

  return (
    <div className="space-y-8">
      <PageTitle sub="Blind dispatch to verified volunteers, delivery jobs, sponsor packs and pledges, and the gratitude wall.">Care delivery and community</PageTitle>
      <ErrorNote error={err ?? jobs.error} />

      {lead && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-navy">Dispatch a request</h2>
          {ready.map((r) => {
            const f = form[r.id] ?? { email: "", start: "", end: "", lat: "", lng: "" };
            const set = (patch: Partial<typeof f>) => setForm({ ...form, [r.id]: { ...f, ...patch } });
            return (
              <div key={r.id} id={r.id} className="scroll-mt-20 rounded-xl target:ring-2 target:ring-brand-navy"><Card>
                <p className="font-semibold">{r.ticket} · {r.sector} · {r.category} · {r.status}</p>
                <form className="mt-2 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(`/care/requests/${r.id}/dispatch`, "POST", { volunteerEmail: f.email, windowStart: new Date(f.start).toISOString(), windowEnd: new Date(f.end).toISOString(), ...(f.lat && f.lng ? { lat: Number(f.lat), lng: Number(f.lng) } : {}) }, [reloadReqs]); }}>
                  <label className="text-sm font-medium sm:col-span-2">Volunteer email<input className={inputClass} type="email" required value={f.email} onChange={(e) => set({ email: e.target.value })} /></label>
                  <label className="text-sm font-medium">Window starts<input className={inputClass} type="datetime-local" required value={f.start} onChange={(e) => set({ start: e.target.value })} /></label>
                  <label className="text-sm font-medium">Window ends<input className={inputClass} type="datetime-local" required value={f.end} onChange={(e) => set({ end: e.target.value })} /></label>
                  <label className="text-sm font-medium">Pin latitude (optional)<input className={inputClass} inputMode="decimal" value={f.lat} onChange={(e) => set({ lat: e.target.value })} /></label>
                  <label className="text-sm font-medium">Pin longitude<input className={inputClass} inputMode="decimal" value={f.lng} onChange={(e) => set({ lng: e.target.value })} /></label>
                  <div><button type="submit" className={solid}>Approve and dispatch</button></div>
                </form>
              </Card></div>
            );
          })}
          {ready.length === 0 && <Card>No reviewed or packed requests waiting.</Card>}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-brand-navy">Delivery jobs</h2>
        {jobs.data?.items.map((j) => (
          <Card key={j.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>{j.ticket} · {j.sector} · {j.status}{j.windowEnd ? ` · until ${fmtDate(j.windowEnd)}` : ""}{j.hasProof ? " · proof photo" : ""}</p>
              {lead && (j.status === "ASSIGNED" || j.status === "IN_PROGRESS") && <button type="button" className={ghost} onClick={() => run(`/care/jobs/${j.id}/cancel`, "POST", {}, [reloadReqs])}>Cancel job</button>}
            </div>
          </Card>
        ))}
        {jobs.data && jobs.data.items.length === 0 && <Card>No jobs yet.</Card>}
      </section>

      {lead && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-brand-navy">Listening chat requests</h2>
            <p className="text-sm text-slate-600">Write to the member, then mark it done. The request is deleted at that moment, so no list of people who asked builds up.</p>
            {chats.data?.items.map((c) => (
              <Card key={c.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>{c.user.name}, {c.user.email} · {c.language} · {c.bestTime} · {fmtDate(c.createdAt)}</p>
                  <button type="button" className={solid} onClick={() => run(`/care/listening/${c.id}/done`, "POST", {}, [chats.reload])}>Contacted, delete</button>
                </div>
              </Card>
            ))}
            {chats.data && chats.data.items.length === 0 && <Card>Nobody is waiting.</Card>}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-brand-navy">Gratitude notes to review</h2>
            {notes.data?.items.map((n) => (
              <Card key={n.id}>
                <p className="text-sm text-slate-600">{n.badge} · {n.packageName}</p>
                <p className="mt-1">{n.message}</p>
                <p className="mt-1 text-xs text-slate-600">Check there is no name, phone number or street before approving.</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" className={solid} onClick={() => run(`/care/gratitude/${n.id}/approve`, "POST", {}, [notes.reload])}>Approve</button>
                  <button type="button" className={ghost} onClick={() => run(`/care/gratitude/${n.id}/reject`, "POST", {}, [notes.reload])}>Reject</button>
                </div>
              </Card>
            ))}
            {notes.data && notes.data.items.length === 0 && <Card>Nothing waiting.</Card>}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-brand-navy">Sponsor pledges</h2>
            <p className="text-sm text-slate-600">No payment is taken on the site. Contact the sponsor, and confirm once the gift has arrived.</p>
            {pledges.data?.items.map((p) => (
              <Card key={p.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>{p.quantity} x {p.pack.title} (£{(p.pack.pricePence / 100).toFixed(2)}) · {p.user ? `${p.user.name}, ${p.user.email}` : "no account"} · {fmtDate(p.createdAt)}{p.confirmed && " · confirmed"}</p>
                  {!p.confirmed && <button type="button" className={solid} onClick={() => run(`/care/pledges/${p.id}/confirm`, "POST", {}, [pledges.reload, packs.reload])}>Confirm received</button>}
                </div>
              </Card>
            ))}
            {pledges.data && pledges.data.items.length === 0 && <Card>No pledges yet.</Card>}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-brand-navy">Sponsor packs</h2>
            {packs.data?.items.map((p) => (
              <Card key={p.id}>
                <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); void run(`/care/packs/${p.id}`, "PUT", { category: p.category, title: String(fd.get("title")), pricePence: Math.round(Number(fd.get("price")) * 100), target: Number(fd.get("target")), active: fd.get("active") === "on", sortOrder: p.sortOrder }, [packs.reload]); }}>
                  <label className="text-sm font-medium">Title<input name="title" className={inputClass} defaultValue={p.title} required /></label>
                  <label className="text-sm font-medium">Price (pounds)<input name="price" className={inputClass} type="number" step="0.01" min="1" defaultValue={(p.pricePence / 100).toFixed(2)} /></label>
                  <label className="text-sm font-medium">Target packs<input name="target" className={inputClass} type="number" min="1" defaultValue={p.target} /></label>
                  <label className="flex min-h-11 items-center gap-2 text-sm font-medium"><input name="active" type="checkbox" defaultChecked={p.active} className="h-5 w-5" />Shown</label>
                  <button type="submit" className={solid}>Save</button>
                </form>
              </Card>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
