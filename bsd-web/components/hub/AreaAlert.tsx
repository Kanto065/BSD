"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { apiCall, type Member } from "@/lib/member-api";
import { ALERT_ICON, type FeedAlert } from "@/lib/voice-api";

// Voice special feature 4: a small pop-up with the newest local alert for the member's own postcode area.
// ponytail: it uses the area on the account and is checked once per visit. A real geofence needs web push and location consent.

const CHECKED = "bc-area-alert-checked";
const CLOSED = "bc-area-alert-closed";

export default function AreaAlert({ apiBase }: { apiBase: string }) {
  const [alert, setAlert] = useState<FeedAlert | null>(null);
  useEffect(() => {
    void (async () => {
      try {
        if (sessionStorage.getItem(CHECKED)) return;
        const { user } = await apiCall<{ user?: Member }>(apiBase, "auth/me");
        sessionStorage.setItem(CHECKED, "1");
        const area = (user?.onboarding?.sector || user?.postcode?.split(" ")[0] || "").toUpperCase();
        if (!/^SA\d{1,2}$/.test(area)) return;
        const { alerts } = await apiCall<{ alerts: FeedAlert[] }>(apiBase, `voice/feed?sector=${area}`);
        if (alerts[0] && alerts[0].id !== localStorage.getItem(CLOSED)) setAlert(alerts[0]);
      } catch { /* signed out, offline or blocked storage: no alert */ }
    })();
  }, [apiBase]);
  if (!alert) return null;
  const close = () => {
    try { localStorage.setItem(CLOSED, alert.id); } catch { /* it closes for this visit */ }
    setAlert(null);
  };
  return (
    <aside role="status" className="fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-30 flex items-start gap-2 rounded-2xl bg-navy-shell p-4 text-white shadow-lg motion-safe:animate-rise print:hidden sm:left-auto sm:w-96 lg:bottom-6">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{ALERT_ICON[alert.kind]} ({alert.sector})</p>
        <p className="mt-1 text-sm text-slate-200">{alert.text}</p>
        <Link href={`/community-voice/feed?sector=${alert.sector}`} onClick={close} className="inline-flex min-h-12 items-center text-sm font-semibold underline">See local alerts</Link>
      </div>
      <button type="button" aria-label="Close alert" onClick={close} className="press flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-white/10"><X className="size-5" aria-hidden="true" /></button>
    </aside>
  );
}
