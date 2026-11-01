"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import type { ClaimMessage } from "@/lib/voice-api";

// The in-app chat of a lost and found claim. It only opens after the secret question was answered correctly.

const btn = "press min-h-12 rounded-full px-5 text-sm font-semibold";

export default function ClaimChat({ apiBase, claimId, finder, onChange }: { apiBase: string; claimId: string; finder: boolean; onChange?: () => void }) {
  const [items, setItems] = useState<ClaimMessage[]>([]);
  const [status, setStatus] = useState("OPEN");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiCall<{ status: string; items: ClaimMessage[] }>(apiBase, `voice/claims/${claimId}/messages`);
      setItems(r.items);
      setStatus(r.status);
    } catch {
      setError("The chat could not be loaded.");
    }
  }, [apiBase, claimId]);
  useEffect(() => { void load(); }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await apiCall(apiBase, `voice/claims/${claimId}/messages`, { body: { body: text } });
      setText("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  async function returned() {
    setBusy(true);
    try {
      await apiCall(apiBase, `voice/claims/${claimId}/returned`, { method: "POST" });
      await load();
      onChange?.();
    } catch {
      setError("Could not update. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <ul role="list" aria-live="polite" className="max-h-72 space-y-2 overflow-y-auto">
        {items.map((m) => (
          <li key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.mine ? "ml-auto bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-slate-200"}`}>{m.body}</li>
        ))}
        {items.length === 0 && <li className="text-sm text-slate-700">No messages yet. Say hello.</li>}
      </ul>
      {status === "RETURNED" ? (
        <p className="mt-3 text-sm font-semibold text-green-800">Marked as returned. Thank you.</p>
      ) : (
        <form onSubmit={send} className="mt-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor={`msg-${claimId}`}>Message</label>
          <input id={`msg-${claimId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900" placeholder="Write a message" />
          <button type="submit" disabled={busy} className={`${btn} bg-top-bar text-white hover:bg-navy-shell disabled:opacity-60`}>Send</button>
          {finder && <button type="button" onClick={returned} disabled={busy} className={`${btn} border border-slate-300 text-navy-shell hover:bg-white`}>Mark as returned</button>}
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
