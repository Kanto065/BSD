"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { amenityLabel, countdown, countdownLabel, whenLabel, type EventItem } from "@/lib/events";

// Horizontal scroll-snap carousel. The countdown refreshes every 30 seconds (it shows minutes). Every number comes from
// the API, which counts real tickets.

export default function FeaturedCarousel({ items, apiBase }: { items: EventItem[]; apiBase: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <ul role="list" className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
      {items.map((e) => (
        <li key={e.ref} className="w-[85%] shrink-0 snap-center sm:w-[26rem]">
          <article className="flex h-full flex-col gap-2 rounded-2xl bg-navy-shell p-5 text-white">
            {e.percent >= 50 && (
              <p className="w-fit rounded-full bg-amber-gold px-3 py-1 text-xs font-bold text-white">{e.left > 0 ? `${e.percent}% Seats Claimed • Only ${e.left} Left!` : "Fully booked"}</p>
            )}
            <p className="text-sm font-semibold text-teal-300" suppressHydrationWarning>{countdownLabel(countdown(e.startsAt, now))}</p>
            <p className="text-sm text-slate-200">{whenLabel(e.startsAt)} | {e.venueName} ({e.postcode})</p>
            <h3 className="font-heading text-xl font-bold leading-snug"><Link href={`/events/${e.ref}`} className="hover:underline">{e.title}</Link></h3>
            {e.amenities.length > 0 && <p className="text-sm text-slate-200">{e.amenities.slice(0, 4).map(amenityLabel).join(" | ")}</p>}
            <div role="progressbar" aria-valuenow={e.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Seats claimed" className="h-2.5 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-amber-gold" style={{ width: `${e.percent}%` }} />
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              <Link href={`/events/${e.ref}`} className="press inline-flex min-h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-navy-shell">Get Free Ticket / RSVP</Link>
              <a href={`${apiBase}/events/${e.ref}/calendar.ics`} className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold text-white ring-1 ring-white/40">Add To Calendar</a>
              <Link href="/travel" className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold text-white ring-1 ring-white/40">Need A Ride?</Link>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
