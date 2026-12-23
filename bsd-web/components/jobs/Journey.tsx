"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { apiCall } from "@/lib/member-api";
import { JOURNEY, JOURNEY_HREFS } from "@/lib/jobs-api";

/** Section 2.2: six steps that open their tool. A signed in member sees which ones are done, read from the account. */
export default function Journey({ apiBase }: { apiBase: string }) {
  const [done, setDone] = useState<boolean[]>([]);
  useEffect(() => { apiCall<{ journey: boolean[] }>(apiBase, "jobs/me").then((r) => setDone(r.journey)).catch(() => undefined); }, [apiBase]);
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {JOURNEY.steps.map((s, i) => (
        <li key={s}>
          <Link href={JOURNEY_HREFS[i]!} className={`press flex min-h-16 items-center gap-3 rounded-2xl border bg-white px-3 py-2 hover:border-top-bar ${done[i] ? "border-emerald-600" : "border-slate-200"}`}>
            <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done[i] ? "bg-emerald-700 text-white" : "bg-slate-100 text-navy-shell"}`}>{done[i] ? <Check className="size-4" /> : i + 1}</span>
            <span className="min-w-0 text-sm font-semibold text-navy-shell">{s}{done[i] && <span className="block text-xs text-emerald-800">Completed</span>}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
