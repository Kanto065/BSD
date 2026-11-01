"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiCall } from "@/lib/member-api";
import ClaimChat from "@/components/voice/ClaimChat";
import VoiceGate from "@/components/voice/VoiceGate";
import type { ClaimRow } from "@/lib/voice-api";

// Lost and found chats: items I claimed and items I found that someone claimed correctly.

export default function MyClaims({ apiBase }: { apiBase: string }) {
  return <VoiceGate apiBase={apiBase} title="Sign in to see your lost and found chats">{() => <List apiBase={apiBase} />}</VoiceGate>;
}

function List({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<ClaimRow[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = () => apiCall<{ items: ClaimRow[] }>(apiBase, "voice/claims").then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items) return <div aria-busy="true" className="h-32 rounded-2xl bg-slate-200/60 motion-safe:animate-pulse" />;
  if (items.length === 0) return <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No lost and found chats yet.</p>;
  return (
    <ul role="list" className="space-y-3">
      {items.map((c) => (
        <li key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-700">{c.role === "owner" ? "You are claiming" : "Someone claimed your found item"} {c.status === "RETURNED" && "(returned)"}</p>
          <p className="font-semibold text-navy-shell"><Link href={`/community-voice/q/${c.ref}`} className="hover:underline">{c.title}</Link></p>
          {c.unlocked ? (
            <>
              <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id} className="press mt-2 min-h-12 rounded-full border border-slate-300 px-5 text-sm font-semibold text-navy-shell hover:bg-slate-50">{open === c.id ? "Hide chat" : "Open chat"}</button>
              {open === c.id && <div className="mt-3"><ClaimChat apiBase={apiBase} claimId={c.id} finder={c.role === "finder"} onChange={load} /></div>}
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-700">Waiting for the right answer. {c.attemptsLeft} tries left.</p>
          )}
        </li>
      ))}
    </ul>
  );
}
