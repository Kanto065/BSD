"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import ClaimChat from "@/components/voice/ClaimChat";
import VoiceGate from "@/components/voice/VoiceGate";
import { LOST_FOUND } from "@/lib/voice-api";

// Shown under a found item: the reclaimer answers the finder's secret question, then chats in the app.

export default function ClaimPanel({ apiBase, refNo }: { apiBase: string; refNo: number }) {
  const [question, setQuestion] = useState<string | null>(null);
  useEffect(() => {
    void fetch(`${apiBase}/voice/posts/${refNo}/challenge`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((r) => setQuestion(r?.question ?? null)).catch(() => setQuestion(null));
  }, [apiBase, refNo]);
  if (!question) return null;
  return (
    <section aria-labelledby="claim-h" className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
      <h2 id="claim-h" className="font-heading text-xl font-bold text-navy-shell">{LOST_FOUND.claimTitle}</h2>
      <p className="mt-1 text-slate-800">{LOST_FOUND.claimLine}</p>
      <div className="mt-3">
        <VoiceGate apiBase={apiBase} title="Sign in to claim this item">{() => <Claim apiBase={apiBase} refNo={refNo} question={question} />}</VoiceGate>
      </div>
    </section>
  );
}

function Claim({ apiBase, refNo, question }: { apiBase: string; refNo: number; question: string }) {
  const [answer, setAnswer] = useState("");
  const [claimId, setClaimId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const r = await apiCall<{ ok: boolean; unlocked: boolean; claimId?: string; attemptsLeft?: number }>(apiBase, `voice/posts/${refNo}/claim`, { body: { answer } });
      if (r.unlocked && r.claimId) setClaimId(r.claimId);
      else setMsg(`That is not the right answer. ${r.attemptsLeft ?? 0} tries left.`);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : "Could not check your answer.");
    } finally {
      setBusy(false);
    }
  }

  if (claimId) return <ClaimChat apiBase={apiBase} claimId={claimId} finder={false} />;
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm font-semibold text-slate-900">{question}
        <input value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={60} required className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900" />
      </label>
      <button type="submit" disabled={busy} className="press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell disabled:opacity-60">{busy ? "Checking..." : "Check my answer"}</button>
      {msg && <p role="alert" className="text-sm font-medium text-red-800">{msg}</p>}
    </form>
  );
}
