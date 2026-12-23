"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { btnOutline, btnPrimary, card } from "@/components/hub/ui";
import { impact, type Me } from "@/lib/impact";

// Section 6 of the Impact page: the member's own numbers, or one button to sign in or join.
export default function DashboardMini({ apiBase }: { apiBase: string }) {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => void impact.me(apiBase).then(setMe).catch(() => undefined), [apiBase]);
  if (!me?.joined) return <Link href="/volunteer/dashboard" className={btnPrimary}>Open Dashboard</Link>;
  const latest = me.references[0];
  const stats = [
    [me.hours.toFixed(1), "Verified hours"], [String(me.references.length), "UK references"],
    [String(me.timeBank.available), "Time Bank credits"], [String(me.badges?.length ?? 0), "Badges"],
  ];
  return (
    <div className={card}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([n, l]) => <div key={l} className="flex flex-col-reverse"><dt className="text-sm text-slate-600">{l}</dt><dd className="font-heading text-2xl font-bold tabular-nums text-navy-shell">{n}</dd></div>)}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/volunteer/checkin" className={btnPrimary}>Start Field Task (QR Check-in)</Link>
        {latest && <Link href={`/volunteer/letter/${latest.code}`} className={btnOutline}>Download Reference (PDF)</Link>}
        <Link href="/volunteer/skills" className={btnOutline}>Skill Barter</Link>
      </div>
    </div>
  );
}
