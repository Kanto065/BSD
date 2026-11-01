"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { apiCall, memberCall } from "@/lib/member-api";
import { CONTACT_WAIT_SECONDS, SHIELD_BANNER, decideShield, kindLabel, shieldContactStart, waUrl, type ShieldMsg } from "@/lib/shield-api";

// "My messages" for Directory and Marketplace: Privacy Shield requests that arrived for the member as an owner (approve,
// decline, reply) and the ones the member sent. Asynchronous only. The owner's alert is the pending count on this page.

const btn = "press touch-manipulation select-none inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold disabled:opacity-60";
const solid = `${btn} bg-slate-900 text-white hover:bg-slate-700`;
const outline = `${btn} border border-slate-300 bg-white text-slate-900 hover:border-slate-900`;
const card = "rounded-2xl border border-slate-200 bg-white p-4";

function useLoad<T>(apiBase: string, path: string, enabled: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(() => {
    apiCall<T>(apiBase, path).then(setData).catch(() => setError(true));
  }, [apiBase, path]);
  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);
  return { data, error, load };
}

export default function ShieldInbox({ apiBase, signInHref, siteName }: { apiBase: string; signInHref: string; siteName: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"received" | "sent">("received");
  useEffect(() => {
    memberCall(apiBase, "me").then((r) => setSignedIn(Boolean(r.user))).catch(() => setSignedIn(false));
  }, [apiBase]);
  if (signedIn === null) return <div aria-busy="true" className="h-40 rounded-2xl bg-slate-200/60 motion-safe:animate-pulse" />;
  if (!signedIn) {
    return (
      <p className={card}>
        Please <Link href={signInHref} className="font-semibold underline">sign in</Link> to see your {siteName} messages.
      </p>
    );
  }
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Messages" className="flex gap-2">
        {(["received", "sent"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={tab === t ? solid : outline}>
            {t === "received" ? "Received" : "Sent"}
          </button>
        ))}
      </div>
      {tab === "received" ? <Received apiBase={apiBase} /> : <Sent apiBase={apiBase} />}
    </div>
  );
}

function Received({ apiBase }: { apiBase: string }) {
  const { data, error, load } = useLoad<{ items: ShieldMsg[]; pending: number }>(apiBase, "shield/messages/received", true);
  const [reply, setReply] = useState<Record<string, string>>({});
  const [fail, setFail] = useState("");
  async function decide(id: string, decision?: "approve" | "decline") {
    const text = reply[id]?.trim();
    setFail("");
    try {
      await decideShield(apiBase, id, { ...(decision ? { decision } : {}), ...(text ? { reply: text } : {}) });
      setReply({ ...reply, [id]: "" });
      load();
    } catch (e) {
      setFail(e instanceof ApiError ? e.message : "Could not save. Please try again.");
    }
  }
  if (error) return <p role="alert" className="text-red-700">Could not load your messages.</p>;
  if (!data) return <p aria-busy="true">Loading...</p>;
  if (!data.items.length) return <p className="text-slate-900">No messages yet.</p>;
  return (
    <div className="space-y-3">
      <p role="status" className="text-sm font-semibold text-slate-900">
        {data.pending ? `${data.pending} contact ${data.pending === 1 ? "request is" : "requests are"} waiting for your decision.` : "No contact requests are waiting."}
      </p>
      {fail && <p role="alert" className="text-sm text-red-700">{fail}</p>}
      {data.items.map((m) => (
        <article key={m.id} className={card}>
          <p className="text-xs font-semibold text-amber-900">{kindLabel(m.kind)} about {m.title}</p>
          <p className="mt-1 text-sm text-slate-900"><span className="font-semibold">{m.from?.name}:</span> {m.body}</p>
          {m.reply && <p className="mt-1 text-sm text-slate-800">Your reply: {m.reply}</p>}
          {m.kind === "CONTACT_REQUEST" && (
            <p className="mt-1 text-sm font-semibold text-slate-900">{m.status === "PENDING" ? "Waiting for your decision" : m.status === "APPROVED" ? "You approved this request" : "You declined this request"}</p>
          )}
          <label className="mt-2 block text-sm font-semibold text-slate-900" htmlFor={`r-${m.id}`}>Reply (optional)</label>
          <textarea id={`r-${m.id}`} rows={2} maxLength={1000} value={reply[m.id] ?? ""} onChange={(e) => setReply({ ...reply, [m.id]: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900" />
          <div className="mt-2 flex flex-wrap gap-2">
            {m.kind === "CONTACT_REQUEST" && m.status === "PENDING" && (
              <>
                <button type="button" className={solid} onClick={() => void decide(m.id, "approve")}>Approve</button>
                <button type="button" className={outline} onClick={() => void decide(m.id, "decline")}>Decline</button>
              </>
            )}
            <button type="button" className={outline} onClick={() => void decide(m.id)}>Send reply</button>
          </div>
        </article>
      ))}
    </div>
  );
}

function Sent({ apiBase }: { apiBase: string }) {
  const { data, error } = useLoad<{ items: ShieldMsg[] }>(apiBase, "shield/messages/sent", true);
  if (error) return <p role="alert" className="text-red-700">Could not load your messages.</p>;
  if (!data) return <p aria-busy="true">Loading...</p>;
  if (!data.items.length) return <p className="text-slate-900">You have not written to anyone yet.</p>;
  return (
    <div className="space-y-3">
      <p role="note" className="text-sm font-semibold text-amber-950">{SHIELD_BANNER}</p>
      {data.items.map((m) => (
        <article key={m.id} className={card}>
          <p className="text-xs font-semibold text-amber-900">{kindLabel(m.kind)} · {m.title}</p>
          <p className="mt-1 text-sm text-slate-900">{m.body}</p>
          {m.reply && <p className="mt-1 text-sm text-slate-800">Reply: {m.reply}</p>}
          {m.kind === "CONTACT_REQUEST" && (
            <p className="mt-1 text-sm font-semibold text-slate-900">{m.status === "PENDING" ? "Waiting for the owner" : m.status === "APPROVED" ? "Approved by the owner" : "Declined by the owner"}</p>
          )}
          {m.kind === "CONTACT_REQUEST" && m.status === "APPROVED" && <div className="mt-2"><Reveal apiBase={apiBase} id={m.id} /></div>}
        </article>
      ))}
    </div>
  );
}

/** The 10 second fraud wait, then the approved contact details. */
function Reveal({ apiBase, id }: { apiBase: string; id: string }) {
  const [phase, setPhase] = useState<"idle" | "wait" | "ready" | "error">("idle");
  const [left, setLeft] = useState(CONTACT_WAIT_SECONDS);
  const [data, setData] = useState<{ whatsapp?: string | null; phone?: string | null; draft?: string } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  async function go() {
    setPhase("wait");
    try {
      const first = await shieldContactStart(apiBase, id);
      let n = first.retryAfterSeconds ?? CONTACT_WAIT_SECONDS;
      setLeft(n);
      timer.current = setInterval(async () => {
        n -= 1;
        if (n > 0) return setLeft(n);
        if (timer.current) clearInterval(timer.current);
        for (let i = 0; i < 3; i++) {
          try {
            setData(await shieldContactStart(apiBase, id, first.token));
            return setPhase("ready");
          } catch (err) {
            if (!(err instanceof ApiError) || err.status !== 425) return setPhase("error");
            await new Promise((res) => setTimeout(res, 1500));
          }
        }
        setPhase("error");
      }, 1000);
    } catch {
      setPhase("error");
    }
  }
  const wa = data ? waUrl(data.whatsapp ?? data.phone, data.draft ?? "") : null;
  return (
    <div className="space-y-2">
      {phase === "idle" && <button type="button" onClick={() => void go()} className={solid}><MessageCircle className="h-5 w-5" aria-hidden="true" />Show contact details</button>}
      {phase === "wait" && (
        <div role="status" aria-live="polite" className="space-y-1">
          <p className="text-base font-semibold text-slate-900">Fraud check: please wait {left} seconds.</p>
          <p className="text-sm text-slate-800">{SHIELD_BANNER}</p>
        </div>
      )}
      {phase === "ready" && (
        <div className="space-y-2">
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${btn} bg-green-800 text-white hover:bg-green-900`}><MessageCircle className="h-5 w-5" aria-hidden="true" />Chat via WhatsApp</a>}
          {data?.phone && <p className="text-sm text-slate-900">Phone: <a className="font-semibold underline" href={`tel:${data.phone.replace(/[^\d+]/g, "")}`}>{data.phone}</a></p>}
        </div>
      )}
      {phase === "error" && <p role="alert" className="text-sm text-red-700">Could not load the contact details. Please try again.</p>}
    </div>
  );
}
