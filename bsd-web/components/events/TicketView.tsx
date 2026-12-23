"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { COPY, TICKET_LABEL, cancelTicket, getTicket, getTicketToken, rideHref, whenLabel, type TicketDetail } from "@/lib/events";

// One ticket. The QR is a 30 second rotating token (never a screenshot that keeps working). Offline: Print / Save as
// PDF gives a one page sheet with the ticket code as a fixed QR, which the organiser can scan or type in.

export function Qr({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then((s) => alive && setSvg(s)).catch(() => alive && setSvg(null));
    return () => {
      alive = false;
    };
  }, [text]);
  // The svg is made by the qrcode library from our own token or code, never from user input.
  return svg
    ? <div role="img" aria-label={label} className={`aspect-square w-full max-w-[260px] bg-white p-2 [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />
    : <div aria-hidden="true" className={`aspect-square w-full max-w-[260px] bg-white ${className}`} />;
}

export default function TicketView({ apiBase, id }: { apiBase: string; id: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to see your ticket">
      {() => <Ticket apiBase={apiBase} id={id} />}
    </HubGate>
  );
}

function Ticket({ apiBase, id }: { apiBase: string; id: string }) {
  const [t, setT] = useState<TicketDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [token, setToken] = useState<{ value: string; left: number } | null>(null);
  const [tokenNote, setTokenNote] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    getTicket(apiBase, id).then(setT).catch((e) => e instanceof ApiError && e.status === 404 ? setMissing(true) : setTokenNote("Could not load this ticket."));
  }, [apiBase, id]);

  const live = !!t && t.status === "ISSUED" && t.event.status !== "CANCELLED" && !cancelled;
  useEffect(() => {
    if (!live) return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await getTicketToken(apiBase, id);
        if (stop) return;
        setToken({ value: r.token, left: r.expiresInSeconds });
        setTokenNote("");
        timer.current = setTimeout(tick, Math.max(2, r.expiresInSeconds - 2) * 1000);
      } catch (e) {
        if (stop) return;
        setToken(null);
        setTokenNote(e instanceof ApiError && e.status === 409 ? e.message : "No connection. Reconnect to show your QR, or use the printed ticket.");
        if (!(e instanceof ApiError)) timer.current = setTimeout(tick, 5000);
      }
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer.current);
    };
  }, [apiBase, id, live]);

  // Count the visible seconds down so the member sees the code is alive.
  const [, force] = useState(0);
  useEffect(() => {
    const i = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(i);
  }, []);

  async function cancel() {
    if (!window.confirm("Cancel this ticket? Your place will be released.")) return;
    try {
      await cancelTicket(apiBase, id);
      setCancelled(true);
    } catch (e) {
      setTokenNote(e instanceof ApiError ? e.message : "Could not cancel.");
    }
  }

  if (missing) return <p className="text-slate-700">Ticket not found. <Link href="/me/tickets" className="font-semibold text-top-bar underline">My tickets</Link></p>;
  if (!t) return <div aria-busy="true" className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />;
  if (cancelled) return <p role="status" className="rounded-xl bg-slate-100 p-4">Ticket cancelled. <Link href="/events" className="font-semibold text-top-bar underline">Browse Events</Link></p>;
  const people = t.adults + t.children;
  return (
    <div>
      {/* The print sheet hides the site chrome and the live QR. */}
      <style>{`@media print { body > :not(div.flex-1) { display: none !important; } .no-print { display: none !important; } .print-only { display: block !important; } }`}</style>
      <article className="mx-auto max-w-sm rounded-3xl bg-navy-shell p-6 text-center text-white">
        <p className="text-xs font-bold tracking-wide text-teal-300">{TICKET_LABEL[t.kind].toUpperCase()}</p>
        <h2 className="mt-1 font-heading text-xl font-bold">{t.event.title}</h2>
        <p className="mt-1 text-sm text-slate-200">{whenLabel(t.event.startsAt)}</p>
        <p className="text-sm text-slate-200">{t.event.venueName} ({t.event.postcode})</p>
        <p className="mt-1 text-sm text-slate-200">{people} {people === 1 ? "person" : "people"}{t.children ? ` (${t.adults} adult${t.adults === 1 ? "" : "s"}, ${t.children} children)` : ""}</p>
        <div className="no-print mt-4 flex flex-col items-center">
          {t.status === "CHECKED_IN" ? (
            <p className="rounded-xl bg-green-600 px-4 py-3 font-bold">Checked in</p>
          ) : t.event.status === "CANCELLED" ? (
            <p className="rounded-xl bg-red-700 px-4 py-3 font-bold">Event cancelled</p>
          ) : token ? (
            <>
              <Qr text={token.value} label="Your ticket QR code" className="rounded-xl" />
              <p className="mt-2 text-sm text-teal-200">This code refreshes every 30 seconds</p>
            </>
          ) : (
            <div className="aspect-square w-full max-w-[260px] animate-pulse rounded-xl bg-white/10" aria-hidden="true" />
          )}
          {tokenNote && <p role="status" className="mt-2 text-sm text-amber-200">{tokenNote}</p>}
        </div>
        <p className="mt-4 font-mono text-2xl font-bold tracking-widest">{t.code}</p>
        <p className="text-xs text-slate-300">Show this code if the camera cannot read your QR.</p>
      </article>

      <div className="no-print mx-auto mt-5 flex max-w-sm flex-wrap justify-center gap-2">
        <button type="button" onClick={() => window.print()} className="press min-h-12 rounded-full bg-top-bar px-5 text-sm font-semibold text-white">Save Offline Ticket PDF</button>
        <a href={`${apiBase}/events/${t.event.ref}/calendar.ics`} className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-slate-300">Add To Calendar</a>
        <Link href={rideHref(t.event)} className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-slate-300">Need A Ride?</Link>
        {t.event.whatsappLink && <a href={t.event.whatsappLink} rel="noopener" className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-slate-300">WhatsApp the organiser</a>}
        {t.status === "ISSUED" && <button type="button" onClick={() => void cancel()} className="press min-h-12 rounded-full px-5 text-sm font-semibold text-red-800 ring-1 ring-red-300">Cancel ticket</button>}
        <Link href="/me/tickets" className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-slate-300">All my tickets</Link>
      </div>
      <p className="no-print mx-auto mt-3 max-w-sm text-center text-xs text-slate-600">{COPY.offlineNote}</p>

      <section className="print-only hidden">
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>{t.event.title}</h1>
        <p>{whenLabel(t.event.startsAt)}</p>
        <p>{t.event.venueName} ({t.event.postcode})</p>
        <p>{TICKET_LABEL[t.kind]} | {people} {people === 1 ? "person" : "people"}</p>
        <div style={{ margin: "16px 0" }}><Qr text={t.code} label={`Ticket code ${t.code}`} /></div>
        <p style={{ fontSize: 28, fontFamily: "monospace", fontWeight: 700 }}>{t.code}</p>
        <p style={{ fontSize: 12 }}>BayConnect Events | Ref {t.event.ref}. Hand this page or the code to the organiser at the door. {COPY.payNote}</p>
      </section>
    </div>
  );
}
