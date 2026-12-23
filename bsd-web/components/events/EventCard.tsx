import Link from "next/link";
import { BadgeCheck, Car, HandHeart } from "lucide-react";
import { amenityLabel, categoryLabel, priceLabel, rideHref, scarcityLabel, showScarcity, whenLabel, type EventItem } from "@/lib/events";

// One event in the feed. The scarcity bar is drawn from the real ticket counts the API sends.

export function ScarcityBar({ e }: { e: Pick<EventItem, "percent" | "left"> }) {
  return (
    <div>
      <div role="progressbar" aria-valuenow={e.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Seats claimed" className="h-2.5 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-amber-gold" style={{ width: `${e.percent}%` }} />
      </div>
      <p className="mt-1 text-sm font-semibold">{scarcityLabel(e)}</p>
    </div>
  );
}

const btn = "press inline-flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-semibold";

export default function EventCard({ e, list = false }: { e: EventItem; list?: boolean }) {
  return (
    <article className={`flex h-full overflow-hidden rounded-2xl border border-slate-200 bg-white ${list ? "flex-col sm:flex-row" : "flex-col"}`}>
      <Link href={`/events/${e.ref}`} className={`block bg-slate-100 ${list ? "sm:w-56 sm:shrink-0" : ""}`} tabIndex={-1} aria-hidden="true">
        {e.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image.thumbUrl} alt="" loading="lazy" className="aspect-[16/9] h-full w-full object-cover" />
        ) : (
          <div className="flex aspect-[16/9] items-center justify-center bg-navy-shell text-sm font-semibold text-white/80">{categoryLabel(e.category)}</div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-700">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 uppercase tracking-wide">{categoryLabel(e.category)}</span>
          <span>{whenLabel(e.startsAt)}</span>
        </p>
        <h3 className="font-heading text-lg font-bold leading-snug text-navy-shell">
          <Link href={`/events/${e.ref}`} className="hover:underline">{e.title}</Link>
        </h3>
        <p className="text-sm text-slate-700">{e.venueName} ({e.postcode})</p>
        <p className="text-sm font-semibold text-slate-900">{priceLabel(e)}</p>
        {/* Verified: the team approved the event. Credits: it has open volunteer roles that log hours. */}
        <ul role="list" className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-slate-800">
          <li className="inline-flex items-center gap-1"><BadgeCheck className="size-4 text-emerald-700" aria-hidden="true" />Verified</li>
          {e.volunteerCredits && <li className="inline-flex items-center gap-1"><HandHeart className="size-4 text-teal-700" aria-hidden="true" />Community Impact Credits</li>}
          <li className="inline-flex items-center gap-1"><Car className="size-4 text-top-bar" aria-hidden="true" />Ride Match Ready</li>
        </ul>
        {e.amenities.length > 0 && (
          <ul role="list" className="flex flex-wrap gap-1.5">
            {e.amenities.slice(0, 4).map((a) => (
              <li key={a} className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-900">{amenityLabel(a)}</li>
            ))}
          </ul>
        )}
        {showScarcity(e) && <ScarcityBar e={e} />}
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <Link href={`/events/${e.ref}`} className={`${btn} bg-top-bar text-white hover:bg-navy-shell`}>Book Ticket</Link>
          <Link href={rideHref(e)} className={`${btn} border border-slate-300 text-slate-800 hover:bg-slate-50`}>Need A Ride?</Link>
          <Link href="/me/tickets" className={`${btn} border border-slate-300 text-slate-800 hover:bg-slate-50`}>Offline Ticket PDF</Link>
        </div>
      </div>
    </article>
  );
}
