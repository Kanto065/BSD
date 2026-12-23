"use client";

import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { card, field, label } from "@/components/hub/ui";
import { impact, type Session, type SkillPost } from "@/lib/impact";

export default function Skills({ apiBase, title = "" }: { apiBase: string; title?: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to use the Time Bank">
      {(m) => <Inner apiBase={apiBase} myName={m.name} title={title} />}
    </HubGate>
  );
}

const btn = "press min-h-12 rounded-full px-5 text-sm font-semibold";

function Inner({ apiBase, title }: { apiBase: string; myName: string; title: string }) {
  const [posts, setPosts] = useState<SkillPost[] | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [f, setF] = useState({ kind: "OFFER", title, description: "" });
  const load = useCallback(async () => {
    try {
      const [p, s, me] = await Promise.all([impact.skills(apiBase), impact.sessions(apiBase), impact.me(apiBase)]);
      setPosts(p.items); setSessions(s.items); setBalance(me.timeBank.available);
    } catch {
      setMsg("Could not load the Time Bank.");
    }
  }, [apiBase]);
  useEffect(() => void load(), [load]);
  const run = async (fn: () => Promise<unknown>, ok = "") => {
    try {
      await fn();
      setMsg(ok);
      await load();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Something went wrong.");
    }
  };

  return (
    <div className="space-y-5">
      <p className={`${card} text-slate-900`}>
        <strong>Time Bank Credit:</strong> 1 hour = 1 credit. {balance != null && <>You have <strong>{balance}</strong> available.</>} Complete the 1-hour session, approve it here, and 1 credit moves from the person who received help to the person who gave it.
      </p>
      <div aria-live="polite">{msg && <p role="status" className="font-semibold text-slate-900">{msg}</p>}</div>

      <section aria-labelledby="my-s" className={card}>
        <h2 id="my-s" className="font-heading text-xl font-bold text-navy-shell">My sessions</h2>
        {sessions.length === 0 ? <p className="mt-2 text-slate-700">No sessions yet.</p> : (
          <ul role="list" className="mt-2 divide-y divide-slate-200">
            {sessions.map((s) => (
              <li key={s.id} className="py-3 text-slate-900">
                <p>{s.title} with {s.other} ({s.role === "PROVIDER" ? "you give" : "you receive"}) | {s.status.toLowerCase()}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {s.canRespond && <><button type="button" className={`${btn} bg-top-bar text-white`} onClick={() => void run(() => impact.act(apiBase, s.id, "accept"))}>Accept</button><button type="button" className={`${btn} ring-1 ring-slate-400`} onClick={() => void run(() => impact.act(apiBase, s.id, "decline"))}>Decline</button></>}
                  {s.canApprove && <button type="button" className={`${btn} bg-top-bar text-white`} onClick={() => void run(() => impact.act(apiBase, s.id, "done"), "Approved. 1 credit was transferred.")}>Session done, transfer 1 credit</button>}
                  {(s.status === "REQUESTED" || s.status === "ACCEPTED") && <button type="button" className={`${btn} text-red-800 ring-1 ring-red-300`} onClick={() => void run(() => impact.act(apiBase, s.id, "cancel"))}>Cancel</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="new-s" className={card}>
        <h2 id="new-s" className="font-heading text-xl font-bold text-navy-shell">Offer or request a skill</h2>
        <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await impact.post(apiBase, f); setF({ kind: f.kind, title: "", description: "" }); }, "Posted."); }}>
          <div><label className={label} htmlFor="s-k">I want to</label><select id="s-k" className={field} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="OFFER">Offer a skill (I can help with...)</option><option value="REQUEST">Request a skill (I need help with...)</option></select></div>
          <div><label className={label} htmlFor="s-t">Title</label><input id="s-t" required minLength={5} maxLength={100} className={field} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="CV review, Bengali/English translation, Canva design" /></div>
          <div><label className={label} htmlFor="s-d">Details</label><textarea id="s-d" required minLength={10} maxLength={500} rows={3} className={field} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <button type="submit" className={`${btn} bg-top-bar text-base text-white`}>Post</button>
        </form>
      </section>

      <section aria-labelledby="open-s">
        <h2 id="open-s" className="font-heading text-xl font-bold text-navy-shell">Open skill posts</h2>
        {!posts ? <div aria-busy="true" className="mt-2 h-24 animate-pulse rounded-2xl bg-slate-200/60" /> : posts.length === 0 ? <p className="mt-2 text-slate-700">No posts yet.</p> : (
          <ul role="list" className="mt-2 space-y-3">
            {posts.map((p) => (
              <li key={p.id} className={card}>
                <p className="text-xs font-bold uppercase text-slate-700">{p.kind === "OFFER" ? "Offers" : "Needs"} | {p.owner}</p>
                <h3 className="font-heading text-lg font-bold text-navy-shell">{p.title}</h3>
                <p className="text-slate-800">{p.description}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" className={`${btn} bg-top-bar text-white`} onClick={() => void run(() => impact.request(apiBase, p.id), "Request sent.")}>{p.kind === "OFFER" ? "Request this session" : "I can help"}</button>
                  <button type="button" className={`${btn} text-slate-800 ring-1 ring-slate-300`} onClick={() => void run(() => impact.close(apiBase, p.id), "Closed.")}>Close my post</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
