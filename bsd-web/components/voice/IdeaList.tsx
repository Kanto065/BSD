"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { apiCall } from "@/lib/member-api";
import { categoryLabel, threadPath, type Idea } from "@/lib/voice-api";

// The idea wall: each idea shows its real Support count. Voting needs a signed-in member; a signed-out visitor is sent to sign in.

export default function IdeaList({ apiBase, ideas, threshold }: { apiBase: string; ideas: Idea[]; threshold: number }) {
  const [counts, setCounts] = useState<Record<number, number>>(() => Object.fromEntries(ideas.map((i) => [i.ref, i.support])));
  const [mine, setMine] = useState<Set<number>>(new Set());
  const [note, setNote] = useState("");

  useEffect(() => {
    void apiCall<{ refs: number[] }>(apiBase, "voice/supports").then((r) => setMine(new Set(r.refs))).catch(() => undefined);
  }, [apiBase]);

  async function toggle(ref: number) {
    setNote("");
    const on = mine.has(ref);
    try {
      const r = await apiCall<{ count: number }>(apiBase, `voice/posts/${ref}/support`, { method: on ? "DELETE" : "PUT" });
      setCounts((c) => ({ ...c, [ref]: r.count }));
      setMine((m) => {
        const n = new Set(m);
        if (on) n.delete(ref); else n.add(ref);
        return n;
      });
    } catch {
      setNote("Please sign in and join BayConnect to support an idea.");
    }
  }

  return (
    <div>
      <ul role="list" className="space-y-3">
        {ideas.map((i) => (
          <li key={i.ref} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-sm text-slate-700">{categoryLabel(i.category)} · {i.sector}</p>
            <h3 className="font-heading text-lg font-bold text-navy-shell"><Link href={threadPath(i)} className="inline-flex min-h-12 items-center hover:underline">{i.title}</Link></h3>
            <p className="text-slate-800">{i.excerpt}</p>
            {i.draftFor && <p className="mt-2 inline-block rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-900 ring-1 ring-teal-200">Project draft started in {i.draftFor === "EVENTS" ? "Events Hub" : i.draftFor === "CARE" ? "Care Hub" : "Impact Hub"}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button type="button" aria-pressed={mine.has(i.ref)} onClick={() => toggle(i.ref)} className={`press inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-semibold ${mine.has(i.ref) ? "bg-top-bar text-white" : "border border-slate-300 text-navy-shell hover:bg-slate-50"}`}>
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />Support ({(counts[i.ref] ?? 0).toLocaleString("en-GB")})
              </button>
              {(counts[i.ref] ?? 0) >= threshold && <span className="text-sm font-semibold text-green-800">Passed {threshold} supporters</span>}
            </div>
          </li>
        ))}
      </ul>
      {note && <p role="status" className="mt-3 text-sm font-medium text-red-800">{note}</p>}
    </div>
  );
}
