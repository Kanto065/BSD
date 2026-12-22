"use client";

import { useEffect, useState } from "react";
import { apiCall } from "@/lib/member-api";

/** Community Contribution Points: answers in Community Voice, helping a newcomer and other credited work, added together. */
export default function ContributionPoints({ apiBase, className = "" }: { apiBase: string; className?: string }) {
  const [points, setPoints] = useState<number | null>(null);
  useEffect(() => {
    apiCall<{ credits: number }>(apiBase, "voice/me").then((r) => setPoints(r.credits)).catch(() => undefined);
  }, [apiBase]);
  if (points === null) return null;
  return <p className={className}>Community Contribution Points: <strong className="tabular-nums">{points}</strong></p>;
}
