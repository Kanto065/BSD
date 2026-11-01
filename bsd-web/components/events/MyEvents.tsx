"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { cancelEvent, getMyEvents, priceLabel, scarcityLabel, whenLabel, type MyEvent } from "@/lib/events";

// The organiser's dashboard: their events with status, ticket counts and the way into the scanner.

const STATUS: Record<string, string> = { PENDING: "Waiting for approval", PUBLISHED: "Live", CANCELLED: "Cancelled or declined" };

export default function MyEvents({ apiBase }: { apiBase: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to see your events">
      {() => <List apiBase={apiBase} />}
    </HubGate>
  );
}

function List({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<MyEvent[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => getMyEvents(apiBase).then((r) => setItems(r.items)).catch(() => setError("Could not load your events.")), [apiBase]);
  useEffect(() => void load(), [load]);

  async function cancel(id: string) {
    const reason = window.prompt("Why is this event cancelled? Guests will see this.");
    if (!reason || reason.trim().length < 3) return;
    try {
      await cancelEvent(apiBase, id, reason.trim());
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel.");
    }
  }

  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!items) return <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />;
  return (
    <div className="space-y-4">
      <Link href="/events/new" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white">Create Event</Link>
      {items.length === 0 && <p className="text-slate-700">You have not hosted an event yet.</p>}
      <ul role="list" className="space-y-3">
        {items.map((e) => (
          <li key={e.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-700">{STATUS[e.status]} | {e.ref}</p>
            <h2 className="mt-1 font-heading text-lg font-bold text-navy-shell">{e.title}</h2>
            <p className="text-sm text-slate-700">{whenLabel(e.startsAt)} | {e.venueName} | {priceLabel(e)}</p>
            <p className="mt-1 text-sm text-slate-800">{e.claimed} of {e.capacity} places booked, {e.checkedIn} tickets checked in. {e.claimed > 0 && scarcityLabel(e)}</p>
            {e.decisionReason && <p className="mt-1 text-sm font-semibold text-red-800">{e.decisionReason}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {e.status === "PUBLISHED" && (
                <>
                  <Link href={`/events/manage/${e.id}`} className="press inline-flex min-h-12 items-center rounded-full bg-navy-shell px-5 text-sm font-semibold text-white">Ticket & Attendance Dashboard</Link>
                  <Link href={`/events/manage/${e.id}/volunteers`} className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-navy-shell">Volunteers</Link>
                  <Link href={`/events/${e.ref}`} className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-slate-300">View page</Link>
                  <button type="button" onClick={() => void cancel(e.id)} className="press min-h-12 rounded-full px-5 text-sm font-semibold text-red-800 ring-1 ring-red-300">Cancel event</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
