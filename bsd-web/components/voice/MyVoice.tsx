"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiCall } from "@/lib/member-api";
import VoiceGate from "@/components/voice/VoiceGate";
import { TYPE_LABEL, categoryLabel, threadPath, type VoiceCard } from "@/lib/voice-api";

// My Voice: Impact Credits and hours, the leaderboard opt-in, my posts with their status, and saved threads.

type Me = { credits: number; hours: number; leaderboard: boolean; trusted: boolean };
type Mine = VoiceCard & { rejectReason: string | null };

export default function MyVoice({ apiBase }: { apiBase: string }) {
  return (
    <VoiceGate apiBase={apiBase} title="Sign in to see your Voice">
      {() => <Inner apiBase={apiBase} />}
    </VoiceGate>
  );
}

function Inner({ apiBase }: { apiBase: string }) {
  const [me, setMe] = useState<Me | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [saved, setSaved] = useState<VoiceCard[]>([]);

  useEffect(() => {
    void apiCall<Me>(apiBase, "voice/me").then(setMe).catch(() => undefined);
    void apiCall<{ items: Mine[] }>(apiBase, "voice/mine").then((r) => setMine(r.items)).catch(() => undefined);
    void apiCall<{ items: VoiceCard[] }>(apiBase, "voice/saved").then((r) => setSaved(r.items)).catch(() => undefined);
  }, [apiBase]);

  async function toggle() {
    if (!me) return;
    const r = await apiCall<{ leaderboard: boolean }>(apiBase, "voice/me", { method: "PATCH", body: { leaderboard: !me.leaderboard } });
    setMe({ ...me, leaderboard: r.leaderboard });
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-heading text-xl font-bold text-navy-shell">My Community Impact Credits</h2>
        {me ? (
          <>
            <p className="mt-2 text-3xl font-bold text-navy-shell">{me.credits} <span className="text-base font-semibold text-slate-700">credits = {me.hours} volunteer hours</span></p>
            <p className="mt-1 text-sm text-slate-700">100 credits = 1 hour. A Best Solution earns 50.</p>
            {me.trusted && <p className="mt-2 text-sm font-semibold text-teal-900">You are a Trusted Contributor.</p>}
            <label className="mt-4 flex min-h-12 items-start gap-3 text-sm text-slate-800">
              <input type="checkbox" checked={me.leaderboard} onChange={toggle} className="mt-1 h-5 w-5" />
              <span>Show me on the Champions leaderboard. Only my postcode area, credits and hours are shown, never my name.</span>
            </label>
          </>
        ) : <p className="mt-2 text-slate-700">Loading...</p>}
      </section>
      <List title="My posts" items={mine} empty="You have not posted yet." mine />
      <List title="Saved discussions" items={saved} empty="Nothing saved yet. Use Save on any thread." />
    </div>
  );
}

function List({ title, items, empty, mine }: { title: string; items: (VoiceCard & { rejectReason?: string | null })[]; empty: string; mine?: boolean }) {
  return (
    <section>
      <h2 className="font-heading text-xl font-bold text-navy-shell">{title}</h2>
      <ul role="list" className="mt-3 space-y-2">
        {items.map((c) => (
          <li key={c.ref} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-700">{TYPE_LABEL[c.type]} · {categoryLabel(c.category)} · {c.refLabel}{mine && ` · ${c.status === "PENDING" ? "Waiting for a moderator" : c.status === "REJECTED" ? "Not approved" : c.status.charAt(0) + c.status.slice(1).toLowerCase()}`}</p>
            {c.status === "PENDING" || c.status === "REJECTED" ? <p className="font-semibold text-navy-shell">{c.title}</p> : <Link href={threadPath(c)} className="inline-flex min-h-12 items-center font-semibold text-navy-shell hover:underline">{c.title}</Link>}
            {c.rejectReason && <p className="text-sm text-red-800">Reason: {c.rejectReason}</p>}
          </li>
        ))}
        {items.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">{empty}</li>}
      </ul>
    </section>
  );
}
