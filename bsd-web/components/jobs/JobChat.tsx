"use client";

import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import TimeAgo from "@/components/TimeAgo";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";

// The in-app relay of Section 2.9, used by swaps and by the open cover requests. It checks for new messages every 15 seconds.

type Chat = { title: string; kind: "COVER" | "SWAP"; with: string; items: { id: string; body: string; createdAt: string; mine: boolean }[] };

export default function JobChat({ apiBase, id }: { apiBase: string; id: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to open this chat">{() => <Room apiBase={apiBase} id={id} />}</HubGate>;
}

function Room({ apiBase, id }: { apiBase: string; id: string }) {
  const [chat, setChat] = useState<Chat | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = `jobs/chats/${encodeURIComponent(id)}`;
  const load = useCallback(
    () => apiCall<Chat>(apiBase, path).then((c) => { setChat(c); setError(""); }).catch((e) => setError(e instanceof ApiError && e.status === 404 ? "This chat was not found in your account." : "Could not load the messages.")),
    [apiBase, path],
  );
  useEffect(() => {
    void load();
    const t = setInterval(() => { if (!document.hidden) void load(); }, 15_000);
    return () => clearInterval(t);
  }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiCall(apiBase, path, { body: { body: text } });
      setText("");
      await load();
    } catch (x) {
      setError(x instanceof ApiError ? x.message : "Could not send. Please try again.");
    } finally { setBusy(false); }
  }

  if (!chat) return error ? <p role="alert" className="text-red-700">{error}</p> : <div aria-busy="true" className="h-48 rounded-2xl bg-slate-200/60 motion-safe:animate-pulse" />;
  return (
    <div className="space-y-4">
      <p className="font-semibold text-navy-shell">{chat.with} <span className="font-normal text-slate-700">about {chat.title}</span></p>
      <ul role="list" aria-live="polite" className="space-y-2">
        {chat.items.map((m) => (
          <li key={m.id} className={`w-fit max-w-[85%] rounded-2xl px-4 py-2 ${m.mine ? "ml-auto bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-slate-200"}`}>
            <p className="whitespace-pre-line break-words">{m.body}</p>
            <p className={`text-xs ${m.mine ? "text-white/80" : "text-slate-600"}`}><TimeAgo iso={m.createdAt} /></p>
          </li>
        ))}
        {chat.items.length === 0 && <li className="text-slate-700">No messages yet. Say hello and ask about the shift.</li>}
      </ul>
      <form onSubmit={send} className="flex items-end gap-2">
        <label className="min-w-0 flex-1 text-sm font-semibold text-slate-800">Message
          <textarea rows={2} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base" />
        </label>
        <button type="submit" disabled={busy || !text.trim()} className="press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell disabled:opacity-60">{busy ? "Sending..." : "Send"}</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
