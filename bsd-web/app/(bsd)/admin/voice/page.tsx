"use client";

import { useEffect, useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { SITES } from "@/lib/site";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, inputClass, useAdminData } from "@/components/admin/ui";

// Community Voice moderation: held and reported posts, live posts (pin, convert), reported answers and Trusted
// Contributors. The API is bsd-api voice.admin.ts. Every action there is audited.

type Item = {
  id: string; ref: number; refLabel: string; type: string; category: string; sector: string; title: string; body: string; anonymous: boolean; status: string;
  pinned: boolean; reportCount: number; createdAt: string; bestAnswerId: string | null; rejectReason: string | null;
  author: { name: string; email: string } | null; reports: { reason: string; note: string | null }[]; _count: { answers: number; signatures: number };
};
type AnswerRow = { id: string; body: string; hidden: boolean; reportCount: number; verified: boolean; post: { ref: number; title: string }; author: { name: string; email: string }; reports: { reason: string; note: string | null }[] };
type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

const TABS = ["Pending", "Reported", "Live", "Answers", "Alerts", "Ideas", "Trusted"] as const;
const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;
const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

function useAct(reload: () => Promise<void>) {
  const { api } = useSession();
  const [error, setError] = useState<unknown>(null);
  const [draft, setDraft] = useState<string | null>(null);
  // Turns a thread or an idea into a draft elsewhere, then shows where the draft is.
  const make = async (path: string, body?: unknown, href?: string) => {
    try {
      const r = await api<{ href?: string }>(path, { method: "POST", body });
      setDraft(r.href ?? href ?? null);
      setError(null);
      await reload();
    } catch (e) {
      setError(e);
    }
  };
  const act = async (path: string, method: string, body?: unknown) => {
    try {
      await api(path, { method, body });
      setError(null);
      await reload();
    } catch (e) {
      setError(e);
    }
  };
  return { error, act, api, make, draft };
}

// A hub page (the event form) is on bayconnect.uk, an admin page is on this site.
function DraftNote({ href }: { href: string | null }) {
  if (!href) return null;
  return <p role="status" className="mb-3 text-sm text-slate-700">Draft ready. <a className="font-semibold underline" href={href.startsWith("/admin") ? href : SITES.hub.origin + href}>Open the draft</a> to check and publish it.</p>;
}

function Posts({ filter }: { filter: "pending" | "reported" | "live" }) {
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<Paged<Item>>(`/voice/queue?filter=${filter}&page=${pageNo}`);
  const a = useAct(reload);
  const [author, setAuthor] = useState<Record<string, string>>({});
  async function reveal(id: string) {
    try {
      const r = await a.api<{ author: { name: string; email: string } }>(`/voice/posts/${id}/author`);
      setAuthor({ ...author, [id]: `${r.author.name} (${r.author.email})` });
    } catch {
      /* the error note on the page covers failures */
    }
  }
  return (
    <div>
      <ErrorNote error={error ?? a.error} />
      <DraftNote href={a.draft} />
      <div className="space-y-3">
        {data?.items.map((p) => (
          <Card key={p.id}>
            <p className="text-sm text-slate-600">{p.refLabel} · {p.type} · {p.category} · {p.sector} · {p.status}{p.pinned && " · pinned"} · {fmtDate(p.createdAt)}</p>
            <p className="mt-1 font-semibold text-brand-navy">{p.title}</p>
            <p className="text-sm text-slate-600">
              {p.anonymous ? (author[p.id] ? `Anonymous post by ${author[p.id]}` : "Anonymous post") : `${p.author?.name} · ${p.author?.email}`} · {p._count.answers} answers{p.type === "PETITION" && ` · ${p._count.signatures} signatures`}
            </p>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{p.body}</p>
            {p.reports.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-amber-900">{p.reports.map((r, i) => <li key={i}>{r.reason}{r.note && ` (${r.note})`}</li>)}</ul>}
            <div className="mt-3 flex flex-wrap gap-2">
              {p.status === "PENDING" && <button type="button" onClick={() => a.act(`/voice/posts/${p.id}/approve`, "POST")} className={solid}>Approve</button>}
              {(p.status === "ACTIVE" || p.status === "RESOLVED") && (
                <>
                  <button type="button" onClick={() => a.act(`/voice/posts/${p.id}/pin`, "POST", { pinned: !p.pinned })} className={ghost}>{p.pinned ? "Unpin" : "Pin"}</button>
                  {p.type !== "PETITION" && <button type="button" onClick={() => { if (window.confirm("Convert this thread to a guide?")) void a.make(`/voice/posts/${p.id}/convert`, undefined, "/admin/portal-guides"); }} className={ghost}>Convert to guide</button>}
                </>
              )}
              {p.status !== "REJECTED" && p.status !== "CONVERTED" && <button type="button" className={ghost} onClick={() => { const reason = window.prompt("Reason shown to the member"); if (reason) void a.act(`/voice/posts/${p.id}/reject`, "POST", { reason }); }}>Reject</button>}
              {p.anonymous && <button type="button" className={ghost} onClick={() => reveal(p.id)}>Reveal author (logged)</button>}
            </div>
          </Card>
        ))}
        {data && data.items.length === 0 && <Card>Nothing here.</Card>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

function Answers() {
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<Paged<AnswerRow>>(`/voice/answers?page=${pageNo}`);
  const a = useAct(reload);
  return (
    <div>
      <ErrorNote error={error ?? a.error} />
      <DraftNote href={a.draft} />
      <div className="space-y-3">
        {data?.items.map((r) => (
          <Card key={r.id}>
            <p className="text-sm text-slate-600">On #BC-VOICE-{r.post.ref}: {r.post.title} · {r.author.name} · {r.reportCount} reports{r.hidden && " · hidden"}{r.verified && " · verified"}</p>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.body}</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-amber-900">{r.reports.map((x, i) => <li key={i}>{x.reason}{x.note && ` (${x.note})`}</li>)}</ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={ghost} onClick={() => a.act(`/voice/answers/${r.id}/hide`, "POST", { hidden: !r.hidden })}>{r.hidden ? "Show again (clears reports)" : "Hide"}</button>
              <button type="button" className={ghost} onClick={() => a.act(`/voice/answers/${r.id}/verify`, "POST", { verified: !r.verified })}>{r.verified ? "Remove verified stamp" : "Mark verified"}</button>
            </div>
          </Card>
        ))}
        {data && data.items.length === 0 && <Card>No reported answers.</Card>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}

type AlertRow = { id: string; kind: string; sector: string; text: string; activeUntil: string | null };

function Alerts() {
  const { data, error, reload } = useAdminData<{ items: AlertRow[] }>("/voice/alerts");
  const a = useAct(reload);
  const [f, setF] = useState({ kind: "BIN", sector: "SA1", text: "", days: "3" });
  return (
    <div className="space-y-4">
      <ErrorNote error={error ?? a.error} />
      <DraftNote href={a.draft} />
      <Card title="New neighbourhood alert">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); await a.act("/voice/alerts", "POST", { kind: f.kind, sector: f.sector, text: f.text, ...(f.days ? { days: Number(f.days) } : {}) }); setF({ ...f, text: "" }); }}>
          <label className="text-sm font-medium">Type<select className={inputClass} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="BIN">Bin collection advice</option><option value="ROAD">Road closure</option><option value="OTHER">Other</option></select></label>
          <label className="text-sm font-medium">Postcode area (or ALL)<input className={inputClass} required value={f.sector} onChange={(e) => setF({ ...f, sector: e.target.value.toUpperCase() })} /></label>
          <label className="text-sm font-medium sm:col-span-2">Text<input className={inputClass} required minLength={5} maxLength={300} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
          <label className="text-sm font-medium">Show for days (blank = until removed)<input className={inputClass} type="number" min={1} max={60} value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></label>
          <div className="flex items-end"><button type="submit" className={solid}>Add alert</button></div>
        </form>
      </Card>
      {data?.items.map((r) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-700"><span className="font-semibold text-brand-navy">{r.kind} · {r.sector}</span> {r.text}{r.activeUntil && ` · until ${fmtDate(r.activeUntil)}`}</p>
            <button type="button" className={ghost} onClick={() => a.act(`/voice/alerts/${r.id}`, "DELETE")}>Remove</button>
          </div>
        </Card>
      ))}
      {data && data.items.length === 0 && <Card>No alerts.</Card>}
    </div>
  );
}

type IdeaRow = { id: string; ref: number; title: string; sector: string; draftFor: string | null; support: number; ready: boolean };

function Ideas() {
  const { data, error, reload } = useAdminData<{ threshold: number; items: IdeaRow[] }>("/voice/ideas");
  const a = useAct(reload);
  return (
    <div className="space-y-3">
      <ErrorNote error={error ?? a.error} />
      <DraftNote href={a.draft} />
      {data && <p className="text-sm text-slate-600">Ideas with at least {data.threshold} supporters are ready for a project draft in Events, Care or Impact.</p>}
      {data?.items.map((i) => (
        <Card key={i.id}>
          <p className="text-sm text-slate-600">#BC-VOICE-{i.ref} · {i.sector} · {i.support} supporters{i.ready && " · ready"}{i.draftFor && ` · draft: ${i.draftFor}`}</p>
          <p className="mt-1 font-semibold text-brand-navy">{i.title}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["EVENTS", "CARE", "IMPACT"] as const).map((t) => <button key={t} type="button" className={i.draftFor === t ? solid : ghost} onClick={() => a.make(`/voice/ideas/${i.id}/draft`, { target: i.draftFor === t ? null : t })}>{i.draftFor === t ? `Drafting in ${t}` : `Start ${t} draft`}</button>)}
          </div>
        </Card>
      ))}
      {data && data.items.length === 0 && <Card>No live ideas yet.</Card>}
    </div>
  );
}

function Trusted({ canEdit }: { canEdit: boolean }) {
  const { data, error, reload } = useAdminData<{ items: { id: string; name: string; email: string }[] }>(canEdit ? "/voice/contributors" : null);
  const a = useAct(reload);
  const [email, setEmail] = useState("");
  if (!canEdit) return <Card>Only admins can grant the Trusted Contributor flag.</Card>;
  return (
    <div className="space-y-4">
      <ErrorNote error={error ?? a.error} />
      <DraftNote href={a.draft} />
      <Card title="Grant Trusted Contributor">
        <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); await a.act("/voice/contributors", "PUT", { email, trusted: true }); setEmail(""); }}>
          <label className="text-sm font-medium">Member email<input className={inputClass} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button type="submit" className={solid}>Grant</button>
        </form>
      </Card>
      {data?.items.map((u) => (
        <Card key={u.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-brand-navy">{u.name} · {u.email}</p>
            <button type="button" className={ghost} onClick={() => a.act("/voice/contributors", "PUT", { email: u.email, trusted: false })}>Remove flag</button>
          </div>
        </Card>
      ))}
      {data && data.items.length === 0 && <Card>No Trusted Contributors yet.</Card>}
    </div>
  );
}

export default function VoiceAdminPage() {
  const { admin } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Pending");
  const { data: counts, reload } = useAdminData<{ pending: number; reported: number; reportedAnswers: number }>("/voice/counts");
  useEffect(() => { void reload(); }, [tab, reload]);
  const badge: Record<string, number | undefined> = { Pending: counts?.pending, Reported: counts?.reported, Answers: counts?.reportedAnswers };
  return (
    <div>
      <PageTitle sub="Review held posts and petitions, handle reports, pin or convert threads and manage Trusted Contributors.">Community Voice</PageTitle>
      <div role="tablist" aria-label="Voice" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={pill(tab === t)}>{t}{badge[t] ? ` (${badge[t]})` : ""}</button>
        ))}
      </div>
      {tab === "Pending" && <Posts filter="pending" />}
      {tab === "Reported" && <Posts filter="reported" />}
      {tab === "Live" && <Posts filter="live" />}
      {tab === "Answers" && <Answers />}
      {tab === "Alerts" && <Alerts />}
      {tab === "Ideas" && <Ideas />}
      {tab === "Trusted" && <Trusted canEdit={atLeast(admin?.role, "ADMIN")} />}
    </div>
  );
}
