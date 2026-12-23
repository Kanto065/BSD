"use client";

import { useEffect, useState } from "react";
import { A, btnOutline, btnPrimary, card, field, label } from "@/components/hub/ui";
import { AIRPORT_CHIPS, BAGGAGE, BUS_BAY_MAP, DELAY_REPAY, TRAIN_FARES, TRANSIT_FROM, duration, gbp, keepRoutes, routeMapHref, routesFor, savedRoutes, type TransitRoute } from "@/lib/travel";

// Timetables typed in by an admin, not a live feed. The last list is kept in the browser, so it still shows with no signal.

export default function TransitHelper({ routes }: { routes: TransitRoute[] }) {
  const [list, setList] = useState(routes);
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState("");
  const [mode, setMode] = useState<"COACH" | "TRAIN">("COACH");
  useEffect(() => {
    if (routes.length > 0) keepRoutes(routes);
    else setList(savedRoutes());
  }, [routes]);
  const shown = routesFor(list, from, to);
  const pick = (on: boolean) => `press min-h-12 rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-slate-200 text-slate-900"}`;
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div><label className={label} htmlFor="th-f">From</label><select id="th-f" value={from} onChange={(e) => setFrom(Number(e.target.value))} className={field}>{TRANSIT_FROM.map((f, i) => <option key={f.label} value={i}>{f.label}</option>)}</select></div>
        <div>
          <p className={label} id="th-t">To</p>
          <div role="group" aria-labelledby="th-t" className="mt-1 flex flex-wrap gap-2">
            {AIRPORT_CHIPS.map((c) => <button key={c.key} type="button" aria-pressed={to === c.key} onClick={() => setTo(to === c.key ? "" : c.key)} className={pick(to === c.key)}>{c.label}</button>)}
          </div>
        </div>
      </div>
      <div aria-live="polite" className="mt-4">
        {shown.length === 0 ? <p className="text-slate-700">No timetable is listed for this route yet. <A href="/travel/rides" className="font-semibold text-top-bar underline">Find a shared ride</A></p> : (
          <ul role="list" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {shown.map((r) => {
              const coach = r.mode === "COACH";
              return (
                <li key={r.id} className={`${card} min-w-0`}>
                  <h3 className="font-semibold text-navy-shell">{r.operator} {r.service}</h3>
                  <p className="mt-1 text-sm text-slate-700">{r.origin} → {r.destination}</p>
                  <p className="mt-1 text-sm text-slate-700">{r.departures} · {duration(r.durationMin)}{r.farePence == null ? "" : ` · ${gbp(r.farePence)}`}</p>
                  <p className="mt-1 text-sm text-slate-700">{coach ? "Young Person Coachcard: 1/3 off coaches" : "16-25 / Student Railcard: 33% off rail"}</p>
                  {!coach && <p className="mt-1 text-sm text-slate-700">Split-Ticket Tip: Book Swansea ➔ Cardiff + Cardiff ➔ London and compare the total.</p>}
                  {r.note && <p className="mt-1 text-sm text-slate-600">{r.note}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.bookUrl && <A href={r.bookUrl} className={`${btnPrimary} text-sm`}>Book / Check Schedule</A>}
                    {coach ? <A href={BUS_BAY_MAP} className={`${btnOutline} text-sm`}>View Bus Bay Map</A> : (
                      <><A href={TRAIN_FARES} className={`${btnOutline} text-sm`}>Check Train Fares</A><A href={DELAY_REPAY} className={`${btnOutline} text-sm`}>Delay Repay Claim</A></>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="mt-3 text-sm text-slate-700">Times are not live. Check the operator before you travel. Show your verified Student Pass on the bus for student fare validation.</p>

      <div className={`${card} mt-4`}>
        <h3 className="font-heading text-lg font-bold text-navy-shell">Airport Transit & Baggage Helper</h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={mode === "COACH"} onClick={() => setMode("COACH")} className={pick(mode === "COACH")}>Express Bus</button>
          <button type="button" aria-pressed={mode === "TRAIN"} onClick={() => setMode("TRAIN")} className={pick(mode === "TRAIN")}>Train</button>
          <A href={routeMapHref(to)} className={`${btnOutline} text-sm`}>Route Map to Swansea Central</A>
        </div>
        <p role="status" className="mt-3 text-slate-800">Luggage limit: <strong>{BAGGAGE[mode]}</strong>. Confirm it with the operator when you book.</p>
      </div>
      <A href="/travel/cheat-sheet" className={`${btnOutline} mt-4`}>Download Offline PDF Airport Transit Schedule</A>
    </div>
  );
}
