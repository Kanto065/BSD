"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Award, Bookmark, Flag, Lock, MessageCircle, ShieldCheck, ThumbsUp } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { apiCall, memberCall, type Member } from "@/lib/member-api";
import TimeAgo from "@/components/TimeAgo";
import VoiceGate from "@/components/voice/VoiceGate";
import { IMPACT_NOTE, REPORT_REASONS, TYPE_LABEL, categoryLabel, whatsappShareLink, type VoiceAnswer, type VoiceThread, type VoiceViewer } from "@/lib/voice-api";

// Section 5 thread: the question, its answers and the actions Reply, Helpful, Best Solution, Save, Report and share.

const act = "press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell hover:bg-slate-50 disabled:opacity-60";

export default function ThreadView({ thread, apiBase, origin }: { thread: VoiceThread; apiBase: string; origin: string }) {
  const [t, setT] = useState(thread);
  const [viewer, setViewer] = useState<VoiceViewer | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [note, setNote] = useState("");

  const reload = useCallback(async () => {
    const r = await fetch(`${apiBase}/voice/posts/${t.ref}`, { credentials: "include", cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (r) setT(r);
    try {
      setViewer(await apiCall<VoiceViewer>(apiBase, `voice/posts/${t.ref}/me`));
    } catch {
      setViewer(null);
    }
  }, [apiBase, t.ref]);

  useEffect(() => {
    void memberCall(apiBase, "me").then((r) => setMember(r.user ?? null)).catch(() => setMember(null));
    void reload();
  }, [apiBase, reload]);

  // One view per open. The count is a number only, no visitor is recorded.
  useEffect(() => { void fetch(`${apiBase}/voice/posts/${thread.ref}/view`, { method: "POST" }).catch(() => undefined); }, [apiBase, thread.ref]);

  async function call(path: string, method: "POST" | "PUT" | "DELETE", body?: unknown, ok = "") {
    setNote("");
    try {
      await apiCall(apiBase, path, { method, ...(body === undefined ? {} : { body }) });
      if (ok) setNote(ok);
      await reload();
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    }
  }

  const link = `${origin}/community-voice/q/${t.ref}`;
  const canPick = !!viewer?.isAuthor && !t.answers.some((a) => a.best) && (t.type === "QUESTION" || t.type === "HELP");

  return (
    <div className="space-y-6">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-700">
          {t.author ? <span className="font-semibold text-navy-shell">{t.author.name} ({t.author.sector}){t.author.trusted && " · Trusted Contributor"}{t.author.badges?.map((b) => ` · ${b}`)}</span> : <span className="inline-flex items-center gap-1 font-semibold text-navy-shell"><Lock className="h-3.5 w-3.5" aria-hidden="true" />Anonymous Post ({t.sector})</span>}
          <span aria-hidden="true">•</span><span><TimeAgo iso={t.createdAt} /></span>
        </p>
        <p className="mt-1 text-sm text-slate-700">Category: {categoryLabel(t.category)} · {TYPE_LABEL[t.type]} · {t.refLabel}{t.views !== undefined && ` · ${t.views.toLocaleString("en-GB")} ${t.views === 1 ? "View" : "Views"}`}</p>
        <h1 className="mt-2 font-heading text-2xl font-bold leading-snug text-navy-shell">{t.title}</h1>
        <p className="mt-3 whitespace-pre-line text-slate-800">{t.body}</p>
        {t.banners.map((b) => (
          <p key={b.key} className="mt-3"><Link href={b.href} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-amber-50 px-3 text-sm font-semibold text-amber-950 ring-1 ring-amber-300 hover:bg-amber-100"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{b.text}</Link></p>
        ))}
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="#reply" className={act}><MessageCircle className="h-4 w-4" aria-hidden="true" />Reply</a>
          <button type="button" className={act} aria-pressed={viewer?.saved ?? false} onClick={() => (viewer ? call(`voice/posts/${t.ref}/save`, viewer.saved ? "DELETE" : "PUT") : setNote("Sign in below to save this thread."))}>
            <Bookmark className="h-4 w-4" aria-hidden="true" />{viewer?.saved ? "Saved" : "Save"}
          </button>
          <a className={act} href={whatsappShareLink(link, t.ref)} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
          {viewer && !viewer.isAuthor && <ReportButton label="Report" onSend={(reason) => call(`voice/posts/${t.ref}/report`, "POST", { reason }, "Thank you. A moderator will look at it.")} />}
        </div>
        {canPick && <p className="mt-3 text-sm text-slate-700">{IMPACT_NOTE}</p>}
        <p role="status" className="mt-2 min-h-5 text-sm font-medium text-slate-800">{note}</p>
      </article>

      <section aria-labelledby="answers">
        <h2 id="answers" className="font-heading text-xl font-bold text-navy-shell">{t.answerCount} {t.answerCount === 1 ? "Answer" : "Answers"}</h2>
        <ul role="list" className="mt-3 space-y-3">
          {t.answers.map((a) => (
            <AnswerItem key={a.id} a={a} refNo={t.ref} viewer={viewer} canPick={canPick} onCall={call} />
          ))}
          {t.answers.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-slate-700">No answers yet. Be the first to help.</li>}
        </ul>
      </section>

      {(t.status === "ACTIVE" || t.status === "RESOLVED") && (
        <section id="reply" aria-labelledby="reply-h">
          <h2 id="reply-h" className="sr-only">Reply</h2>
          <VoiceGate apiBase={apiBase} title="Sign in to answer">
            {(m) => <ReplyForm apiBase={apiBase} thread={t} name={member?.name ?? m.name} onDone={reload} />}
          </VoiceGate>
        </section>
      )}
    </div>
  );
}

function AnswerItem({ a, refNo, viewer, canPick, onCall }: { a: VoiceAnswer; refNo: number; viewer: VoiceViewer | null; canPick: boolean; onCall: (path: string, method: "POST" | "PUT" | "DELETE", body?: unknown, ok?: string) => Promise<void> }) {
  const marked = viewer?.helpful.includes(a.id) ?? false;
  return (
    <li className={`rounded-2xl border bg-white p-4 sm:p-5 ${a.best ? "border-green-600 ring-1 ring-green-600" : "border-slate-200"}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
        <span className="font-semibold text-navy-shell">{a.author ? `${a.author.name} (${a.author.sector})` : "Member"}</span>
        {a.author?.trusted && <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-900 ring-1 ring-teal-200">Trusted Contributor</span>}
        <span><TimeAgo iso={a.createdAt} /></span>
      </p>
      {a.best && <p className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-green-800"><Award className="h-4 w-4" aria-hidden="true" />Best Solution</p>}
      {a.verified && <p className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-green-800"><ShieldCheck className="h-4 w-4" aria-hidden="true" />VERIFIED BY: TRUSTED CONTRIBUTOR</p>}
      <p className="mt-2 whitespace-pre-line text-slate-800">{a.body}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={act} aria-pressed={marked} disabled={!viewer} onClick={() => onCall(`voice/answers/${a.id}/helpful`, "POST")}>
          <ThumbsUp className="h-4 w-4" aria-hidden="true" />Helpful ({a.helpful})
        </button>
        {canPick && <PickButton postRef={refNo} answerId={a.id} onCall={onCall} />}
        {viewer?.trusted && !a.verified && <button type="button" className={act} onClick={() => onCall(`voice/answers/${a.id}/verify`, "POST", undefined, "Marked as verified.")}>Verify</button>}
        {viewer && <ReportButton label="Report" onSend={(reason) => onCall(`voice/answers/${a.id}/report`, "POST", { reason }, "Thank you. A moderator will look at it.")} />}
      </div>
    </li>
  );
}

function PickButton({ postRef: refNo, answerId, onCall }: { postRef: number; answerId: string; onCall: (path: string, method: "POST", body?: unknown, ok?: string) => Promise<void> }) {
  return (
    <button type="button" className={`${act} border-green-700 text-green-900`} onClick={() => void onCall(`voice/posts/${refNo}/best`, "POST", { answerId }, "Best Solution chosen. +50 Community Impact Credits went to the answerer.")}>
      <Award className="h-4 w-4" aria-hidden="true" />Best Solution
    </button>
  );
}

function ReportButton({ label, onSend }: { label: string; onSend: (reason: string) => void }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <span className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="report-reason">Reason</label>
      <select id="report-reason" className="min-h-12 rounded-full border border-slate-300 bg-white px-3 text-sm" defaultValue="" onChange={(e) => { if (e.target.value) { onSend(e.target.value); setOpen(false); } }}>
        <option value="" disabled>Choose a reason</option>
        {REPORT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <button type="button" className={act} onClick={() => setOpen(false)}>Cancel</button>
    </span>
  ) : (
    <button type="button" className={act} onClick={() => setOpen(true)}><Flag className="h-4 w-4" aria-hidden="true" />{label}</button>
  );
}

function ReplyForm({ apiBase, thread, name, onDone }: { apiBase: string; thread: VoiceThread; name: string; onDone: () => Promise<void> }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    setBusy(true);
    setError("");
    try {
      await apiCall(apiBase, `voice/posts/${thread.ref}/answers`, { body: { body } });
      setBody("");
      await onDone();
    } catch (e) {
      setError(e instanceof ApiError ? `${e.message} ${Object.values(e.fieldErrors).join(" ")}` : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <label className="block text-sm font-semibold text-slate-800">Your answer, {name}
        <textarea className="mt-1 min-h-32 w-full rounded-xl border border-slate-300 px-3 py-2 text-base focus-visible:outline-top-bar" rows={5} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
      </label>
      <p className="mt-1 text-sm text-slate-700">Share what you know. This is community advice and not legal, medical or immigration advice.</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="button" disabled={busy || body.trim().length < 5} onClick={send} className="press mt-3 min-h-12 rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-60">{busy ? "Posting..." : "Post answer"}</button>
    </div>
  );
}
