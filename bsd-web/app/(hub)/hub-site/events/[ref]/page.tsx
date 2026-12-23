import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGet, publicApiBase } from "@/lib/api";
import { COPY, amenityLabel, categoryLabel, priceLabel, rideHref, whenLabel, type EventDetail } from "@/lib/events";
import { ScarcityBar } from "@/components/events/EventCard";
import BookPanel from "@/components/events/BookPanel";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }) {
  const r = await apiGet<EventDetail>(`/events/${encodeURIComponent((await params).ref)}`);
  return { title: r.ok ? `${r.data.title} | BayConnect Events` : "Event | BayConnect" };
}

export default async function Page({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const r = await apiGet<EventDetail>(`/events/${encodeURIComponent(ref)}`);
  if (!r.ok) notFound();
  const e = r.data;
  const apiBase = publicApiBase();
  const cancelled = e.status === "CANCELLED";
  const link = "press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-slate-300 text-slate-800 hover:bg-slate-50";
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <p className="text-sm"><Link href="/events" className="font-semibold text-top-bar underline">All events</Link></p>
      {e.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.image.url} alt="" className="mt-4 aspect-[16/9] w-full rounded-2xl object-cover" />
      )}
      <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-700">{categoryLabel(e.category)} | {e.ref}</p>
      <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-navy-shell">{e.title}</h1>
      {cancelled && (
        <p role="status" className="mt-3 rounded-xl bg-red-50 p-4 font-semibold text-red-900">This event has been cancelled.{e.cancelReason ? ` ${e.cancelReason}` : ""}</p>
      )}
      <p className="mt-2 text-lg text-slate-800">{whenLabel(e.startsAt)}</p>
      <p className="text-slate-800">{e.venueName} ({e.postcode})</p>
      <p className="mt-1 font-semibold text-slate-900">{priceLabel(e)}</p>
      {e.amenities.length > 0 && (
        <ul role="list" className="mt-3 flex flex-wrap gap-1.5">
          {e.amenities.map((a) => <li key={a} className="rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">{amenityLabel(a)}</li>)}
        </ul>
      )}
      <div className="mt-4 max-w-md"><ScarcityBar e={e} /></div>
      <p className="mt-5 max-w-[65ch] whitespace-pre-line text-slate-800">{e.description}</p>
      <p className="mt-3 text-sm text-slate-700">Organised by {e.organiserName}</p>

      {!cancelled && <BookPanel apiBase={apiBase} event={e} />}

      <div className="mt-8 flex flex-wrap gap-2">
        {!cancelled && <a href={`${apiBase}/events/${e.ref}/calendar.ics`} className={link}>Add To Calendar</a>}
        <Link href={rideHref(e)} className={link}>Need A Ride?</Link>
        {e.whatsappLink && <a href={e.whatsappLink} className={link} rel="noopener">Message the organiser on WhatsApp</a>}
      </div>
      <p className="mt-6 max-w-[65ch] text-sm text-slate-700">{COPY.payNote}</p>
    </main>
  );
}
