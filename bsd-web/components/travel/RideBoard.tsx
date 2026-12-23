"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/admin-session";
import { card, field, label } from "@/components/hub/ui";
import { COPY, gbp, getRides, rideContact, whenLabel, type Destination, type Ride, type RidePage } from "@/lib/travel";

// Public ride list with filters. The phone number is never in this data: Contact asks the API, which answers only a
// signed in member, and opens WhatsApp with a prepared message.

export default function RideBoard({ apiBase, destinations, trip }: { apiBase: string; destinations: Destination[]; /** Set when the member comes from an event. */ trip?: { at: string; place: string } }) {
  const [to, setTo] = useState("");
  const [zone, setZone] = useState("");
  const [date, setDate] = useState(trip?.at.slice(0, 10) ?? "");
  const postHref = `/travel/rides/new${trip ? `?${new URLSearchParams(trip)}` : ""}`;
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RidePage | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (to) qs.set("to", to);
    if (/^SA\d{1,2}$/i.test(zone.trim())) qs.set("zone", zone.trim());
    if (date) qs.set("date", date);
    if (page > 1) qs.set("page", String(page));
    setError("");
    getRides(apiBase, qs.size ? `?${qs}` : "").then(setData).catch(() => setError("Could not load rides right now."));
  }, [apiBase, to, zone, date, page]);
  useEffect(() => void load(), [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div>
      {trip && <p className={`${card} mb-4 text-slate-800`}>Going to <strong>{trip.place}</strong>? These are the rides on that day. Driving there yourself? <Link href={postHref} className="font-semibold text-top-bar underline">Offer seats for this event</Link>.</p>}
      <form onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className={label} htmlFor="rb-to">Going to</label>
          <select id="rb-to" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={field}>
            <option value="">All destinations</option>
            {destinations.filter((d) => d.key !== "OTHER").map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="rb-zone">Leaving from (SA1, SA2...)</label>
          <input id="rb-zone" value={zone} maxLength={5} onChange={(e) => { setZone(e.target.value.toUpperCase()); setPage(1); }} className={field} placeholder="SA1" />
        </div>
        <div>
          <label className={label} htmlFor="rb-date">Date</label>
          <input id="rb-date" type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className={field} />
        </div>
      </form>

      <div aria-live="polite" className="mt-5">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {!data && !error && <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />}
        {data && data.items.length === 0 && <p className={`${card} text-slate-700`}>No rides match yet. Be the first: <Link href={postHref} className="font-semibold text-top-bar underline">post a fuel-cap ride</Link>.</p>}
        <ul role="list" className="space-y-3">
          {data?.items.map((r) => <li key={r.ref}><RideCard apiBase={apiBase} r={r} /></li>)}
        </ul>
        {pages > 1 && (
          <nav aria-label="Pages" className="mt-5 flex items-center justify-between">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="press min-h-12 rounded-full px-5 font-semibold ring-1 ring-slate-400 disabled:opacity-40">Previous</button>
            <span className="text-sm text-slate-700">Page {page} of {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="press min-h-12 rounded-full px-5 font-semibold ring-1 ring-slate-400 disabled:opacity-40">Next</button>
          </nav>
        )}
      </div>
    </div>
  );
}

export function RideCard({ apiBase, r, mine }: { apiBase: string; r: Ride; mine?: boolean }) {
  const [msg, setMsg] = useState("");
  async function contact() {
    setMsg("");
    try {
      const { link } = await rideContact(apiBase, r.ref);
      window.open(link, "_blank", "noopener,noreferrer");
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) setMsg("Sign in to BayConnect to contact the driver. It takes a minute and keeps phone numbers away from bots.");
      else setMsg(e instanceof ApiError ? e.message : "Could not open WhatsApp right now.");
    }
  }
  return (
    <article className={card}>
      <h3 className="font-heading text-lg font-bold text-navy-shell">{r.originZone} ➔ {r.destinationName} <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900 align-middle">{r.status === "ACTIVE" ? "Active Ride" : r.status}</span></h3>
      <p className="mt-1 text-slate-800">Departure: {whenLabel(r.departureAt)} | Seats Available: {r.seatsAvailable} / {r.totalSeats}</p>
      <p className="mt-1 text-slate-800">
        Driver: {r.driver.name}
        {r.driver.resident && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">✓ Resident Verified</span>}
        {r.driver.student && <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-900">Verified Student</span>}
        {r.driver.volunteer && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-950">Volunteer</span>}
      </p>
      <p className="mt-1 text-slate-800">Vehicle: {r.vehicle} | Max Luggage: {r.luggageLabel}</p>
      <p className="mt-1 font-semibold text-slate-900">Cost Share Contribution: {gbp(r.askedPence)} / seat <span className="font-normal text-slate-700">(DVLA Upper Cap Protected: Max {gbp(r.capPence)}/seat)</span></p>
      <p className="mt-1 text-sm text-slate-700">Public view shows postcode sector {r.originZone} only. {COPY.noParcel}</p>
      {r.hideReason && <p className="mt-1 text-sm font-semibold text-red-800">Taken down: {r.hideReason}</p>}
      {!mine && (
        <>
          <button type="button" onClick={() => void contact()} className="press mt-3 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Contact Driver on WhatsApp</button>
          <p className="mt-1 text-xs text-slate-700">Requires a signed in BayConnect account.</p>
          {msg && <p role="alert" className="mt-2 text-sm font-semibold text-red-800">{msg} <Link href="/travel/rides/mine" className="underline">Sign in</Link></p>}
        </>
      )}
    </article>
  );
}
