"use client";

import { useState } from "react";
import { useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, buttonClass, inputClass, useAdminData } from "@/components/admin/ui";

// Events content: heritage "On This Day" entries, member voices waiting for review, and the annual calendar.
// The API is bsd-api events.admin.ts (/admin/events/heritage, /voices, /milestones).

const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;

export default function Page() {
  const { api } = useSession();
  const h = useAdminData<{ items: { id: string; month: number; day: number; year: number | null; title: string }[] }>("/events/heritage");
  const v = useAdminData<{ items: { id: string; message: string; sector: string }[] }>("/events/voices");
  const m = useAdminData<{ items: { id: string; title: string; blurb: string | null; whenText: string | null }[] }>("/events/milestones");
  const [err, setErr] = useState<unknown>(null);
  const [hf, setHf] = useState({ month: "1", day: "1", year: "", title: "", body: "" });
  const [mf, setMf] = useState({ title: "", blurb: "", whenText: "" });

  async function run(path: string, method: string, body: unknown, reload: () => Promise<void>) {
    try {
      await api(path, { method, body });
      setErr(null);
      await reload();
    } catch (e) {
      setErr(e);
    }
  }

  return (
    <div className="space-y-8">
      <PageTitle sub="Heritage entries, member voices and the annual calendar shown on the Events hub.">Events content</PageTitle>
      <ErrorNote error={err ?? h.error ?? v.error ?? m.error} />

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-brand-navy">Member voices to review</h2>
        {v.data?.items.map((x) => (
          <Card key={x.id}>
            <p className="text-sm text-slate-700">Member in {x.sector}</p>
            <p className="mt-1">{x.message}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" className={solid} onClick={() => run(`/events/voices/${x.id}/approve`, "POST", {}, v.reload)}>Approve</button>
              <button type="button" className={ghost} onClick={() => run(`/events/voices/${x.id}/reject`, "POST", {}, v.reload)}>Reject</button>
            </div>
          </Card>
        ))}
        {v.data && v.data.items.length === 0 && <Card>Nothing waiting.</Card>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-brand-navy">On This Day entries</h2>
        <Card>
          <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void run("/events/heritage", "POST", { month: Number(hf.month), day: Number(hf.day), year: hf.year ? Number(hf.year) : null, title: hf.title, body: hf.body }, h.reload).then(() => setHf({ ...hf, title: "", body: "" })); }}>
            <label className="text-sm font-medium">Month<input className={inputClass} type="number" min={1} max={12} value={hf.month} onChange={(e) => setHf({ ...hf, month: e.target.value })} /></label>
            <label className="text-sm font-medium">Day<input className={inputClass} type="number" min={1} max={31} value={hf.day} onChange={(e) => setHf({ ...hf, day: e.target.value })} /></label>
            <label className="text-sm font-medium">Year (optional)<input className={inputClass} type="number" value={hf.year} onChange={(e) => setHf({ ...hf, year: e.target.value })} /></label>
            <label className="text-sm font-medium sm:col-span-3">Title<input className={inputClass} required value={hf.title} onChange={(e) => setHf({ ...hf, title: e.target.value })} /></label>
            <label className="text-sm font-medium sm:col-span-3">Story<textarea className={inputClass} required rows={3} value={hf.body} onChange={(e) => setHf({ ...hf, body: e.target.value })} /></label>
            <div><button type="submit" className={solid}>Add entry</button></div>
          </form>
        </Card>
        {h.data?.items.map((x) => (
          <Card key={x.id}>
            <div className="flex items-center justify-between gap-2"><p>{x.day}/{x.month}{x.year ? `/${x.year}` : ""} {x.title}</p><button type="button" className={ghost} onClick={() => run(`/events/heritage/${x.id}`, "DELETE", undefined, h.reload)}>Delete</button></div>
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-brand-navy">Annual calendar</h2>
        <Card>
          <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void run("/events/milestones", "POST", { title: mf.title, blurb: mf.blurb || null, whenText: mf.whenText || null }, m.reload).then(() => setMf({ title: "", blurb: "", whenText: "" })); }}>
            <label className="text-sm font-medium">Title<input className={inputClass} required value={mf.title} onChange={(e) => setMf({ ...mf, title: e.target.value })} /></label>
            <label className="text-sm font-medium">When (text)<input className={inputClass} value={mf.whenText} onChange={(e) => setMf({ ...mf, whenText: e.target.value })} /></label>
            <label className="text-sm font-medium">Line<input className={inputClass} value={mf.blurb} onChange={(e) => setMf({ ...mf, blurb: e.target.value })} /></label>
            <div><button type="submit" className={solid}>Add milestone</button></div>
          </form>
        </Card>
        {m.data?.items.map((x) => (
          <Card key={x.id}>
            <div className="flex items-center justify-between gap-2"><p>{x.title}{x.whenText ? ` (${x.whenText})` : ""}</p><button type="button" className={ghost} onClick={() => run(`/events/milestones/${x.id}`, "DELETE", undefined, m.reload)}>Delete</button></div>
          </Card>
        ))}
      </section>
    </div>
  );
}
