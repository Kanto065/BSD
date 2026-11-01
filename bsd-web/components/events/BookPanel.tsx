"use client";

import Link from "next/link";
import { useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { COPY, TICKET_HINT, TICKET_LABEL, bookTicket, pounds, type EventDetail, type TicketTypeInfo } from "@/lib/events";

// Ticket types of one event and the 1-tap booking. Signed out visitors see the sign in gate. The API decides who may
// take which type (verified student, active Privilege Pass) and says so in plain words.

const btn = "press min-h-12 rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-60";

export default function BookPanel({ apiBase, event }: { apiBase: string; event: EventDetail }) {
  return (
    <section aria-labelledby="book" className="mt-8">
      <h2 id="book" className="font-heading text-xl font-bold text-navy-shell">Get Your Ticket</h2>
      <div className="mt-3">
        <HubGate apiBase={apiBase} title="Sign in or create an account to book a ticket">{() => <Types apiBase={apiBase} event={event} />}</HubGate>
      </div>
    </section>
  );
}

function Types({ apiBase, event }: { apiBase: string; event: EventDetail }) {
  const [done, setDone] = useState<{ id: string; code: string } | null>(null);
  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-green-200 bg-green-50 p-5">
        <p className="font-semibold text-green-900">You are booked. Your ticket code is {done.code}.</p>
        <Link href={`/me/tickets/${done.id}`} className={`${btn} mt-3 inline-flex items-center`}>Open My Ticket</Link>
      </div>
    );
  }
  return (
    <ul role="list" className="grid gap-3 sm:grid-cols-2">
      {event.ticketTypes.map((t) => <li key={t.id}><TypeCard apiBase={apiBase} event={event} t={t} onDone={setDone} /></li>)}
      {event.ticketTypes.length === 0 && <li className="text-slate-700">No tickets are available.</li>}
    </ul>
  );
}

function TypeCard({ apiBase, event, t, onDone }: { apiBase: string; event: EventDetail; t: TicketTypeInfo; onDone: (d: { id: string; code: string }) => void }) {
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const full = t.left <= 0 || event.left <= 0;
  const price = t.kind === "PASS" && t.discountPercent ? `${pounds(t.price)} (${t.discountPercent}% off ${pounds(t.pricePence)})` : t.price === 0 ? "Free" : pounds(t.price);

  async function go() {
    setBusy(true);
    setError("");
    try {
      const r = await bookTicket(apiBase, event.ref, { typeId: t.id, ...(t.kind === "FAMILY" ? { adults, children } : {}) });
      onDone({ id: r.ticketId, code: r.code });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not book. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const sel = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
  return (
    <div className="flex h-full flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="font-semibold text-navy-shell">{TICKET_LABEL[t.kind]} <span className="font-normal text-slate-700">| {price}</span></p>
      <p className="text-sm text-slate-600">({TICKET_HINT[t.kind]})</p>
      <p className="text-sm text-slate-700">{full ? "Sold out" : `${t.left} left`}</p>
      {t.kind === "FAMILY" && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-semibold text-slate-800">Adults
            <select className={sel} value={adults} onChange={(e) => setAdults(Number(e.target.value))}>{Array.from({ length: t.maxAdults ?? 2 }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label className="text-sm font-semibold text-slate-800">Children
            <select className={sel} value={children} onChange={(e) => setChildren(Number(e.target.value))}>{Array.from({ length: (t.maxChildren ?? 3) + 1 }, (_, i) => i).map((n) => <option key={n}>{n}</option>)}</select>
          </label>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="button" onClick={go} disabled={busy || full} className={`${btn} mt-auto`}>{busy ? "Booking..." : t.price === 0 ? "Get Free Ticket / RSVP" : "Reserve Ticket"}</button>
      {t.price > 0 && <p className="text-xs text-slate-600">{COPY.payNote}</p>}
    </div>
  );
}
