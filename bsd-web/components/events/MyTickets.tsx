"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { TICKET_LABEL, getMyTickets, whenLabel, type MyTicket } from "@/lib/events";

// /me/tickets: every ticket the member holds, soonest event first.

export default function MyTickets({ apiBase }: { apiBase: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to see your tickets">
      {() => <TicketList apiBase={apiBase} />}
    </HubGate>
  );
}

export function TicketList({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<MyTicket[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    getMyTickets(apiBase).then((r) => setItems(r.items)).catch(() => setError(true));
  }, [apiBase]);
  if (error) return <p role="alert" className="text-red-700">Could not load your tickets.</p>;
  if (!items) return <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />;
  if (!items.length) return <p className="text-slate-700">You have no tickets yet. <Link href="/events" className="font-semibold text-top-bar underline">Browse Events</Link></p>;
  return (
    <ul role="list" className="space-y-3">
      {items.map((t) => (
        <li key={t.id}>
          <Link href={`/me/tickets/${t.id}`} className="card-lift flex min-h-12 flex-col rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
              {TICKET_LABEL[t.kind]} | {t.status === "CHECKED_IN" ? "Checked in" : t.event.status === "CANCELLED" ? "Event cancelled" : "Ready"}
            </span>
            <span className="mt-1 font-heading text-lg font-bold text-navy-shell">{t.event.title}</span>
            <span className="text-sm text-slate-700">{whenLabel(t.event.startsAt)} | {t.event.venueName} ({t.event.postcode})</span>
            <span className="text-sm text-slate-700">Code {t.code} | {t.adults + t.children} {t.adults + t.children === 1 ? "person" : "people"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
