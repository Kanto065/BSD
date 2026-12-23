"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { RideCard } from "@/components/travel/RideBoard";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { card, field, label } from "@/components/hub/ui";
import { COPY, capPreview, getMyRides, gbp, patchRide, postRide, type Ride, type TravelSettings } from "@/lib/travel";

const input = field;

/** Post a ride. The cap is worked out by the server; the preview here only helps the driver choose a fair price. */
type Trip = { at: string; place: string };
export function PostRide({ apiBase, trip }: { apiBase: string; trip?: Trip }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to post a ride">
      {() => <Form apiBase={apiBase} trip={trip} />}
    </HubGate>
  );
}

function Form({ apiBase, trip }: { apiBase: string; trip?: Trip }) {
  const [s, setS] = useState<TravelSettings | null>(null);
  const [f, setF] = useState({ inbound: false, destinationKey: trip ? "OTHER" : "LHR_T5", destinationName: trip?.place ?? "", miles: "", originZone: "SA1", departureAt: trip?.at ?? "", totalSeats: "3", toll: "", asked: "", luggage: "MEDIUM_SUITCASE", vehicle: "Car", whatsapp: "", consent: false });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ ref: string; cap: number } | null>(null);
  useEffect(() => void apiCall<TravelSettings>(apiBase, "travel/settings").then(setS).catch(() => setErrs({ form: "Could not load the form." })), [apiBase]);

  if (done) {
    return (
      <div role="status" className={card}>
        <h2 className="font-heading text-xl font-bold text-navy-shell">Your ride is live</h2>
        <p className="mt-2 text-slate-800">Reference {done.ref}. The most you can ask is {gbp(done.cap)} per seat.</p>
        <Link href="/travel/rides/mine" className="press mt-4 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white">Manage my rides</Link>
      </div>
    );
  }
  if (!s) return <div aria-busy="true" className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />;

  const dest = s.destinations.find((d) => d.key === f.destinationKey);
  const miles = f.destinationKey === "OTHER" ? Math.min(s.maxMiles, parseInt(f.miles || "0", 10) || 0) : dest?.miles ?? 0;
  const cap = capPreview(miles, Math.round(parseFloat(f.toll || "0") * 100) || 0, parseInt(f.totalSeats || "0", 10) || 0, s.ratePencePerMile);
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const err = (k: string) => errs[k] && <p role="alert" id={`e-${k}`} className="mt-1 text-sm font-semibold text-red-800">{errs[k]}</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      const r = await postRide(apiBase, {
        inbound: f.inbound, destinationKey: f.destinationKey,
        ...(f.destinationKey === "OTHER" ? { destinationName: f.destinationName, miles: parseInt(f.miles || "0", 10) || undefined } : {}),
        originZone: f.originZone, departureAt: f.departureAt ? new Date(f.departureAt).toISOString() : "", totalSeats: parseInt(f.totalSeats, 10) || 0,
        tollsPence: Math.round(parseFloat(f.toll || "0") * 100) || 0, askedPence: Math.round(parseFloat(f.asked || "0") * 100) || 0, luggage: f.luggage, vehicle: f.vehicle, whatsapp: f.whatsapp, consent: f.consent,
      });
      setDone({ ref: r.ref, cap: r.capPence });
    } catch (x) {
      setErrs(x instanceof ApiError ? { ...x.fieldErrors, form: x.message } : { form: "Could not post the ride." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-4`} noValidate>
      <p className="text-slate-800">{COPY.rideTag} Drivers may share fuel and tolls only. You cannot make a profit.</p>
      <div>
        <label className={label} htmlFor="p-dir">Direction</label>
        <select id="p-dir" className={input} value={f.inbound ? "in" : "out"} onChange={(e) => set("inbound", e.target.value === "in")}>
          <option value="out">From South Wales</option><option value="in">To South Wales</option>
        </select>
      </div>
      <div>
        <label className={label} htmlFor="p-dest">{f.inbound ? "Leaving from" : "Destination"}</label>
        <select id="p-dest" className={input} value={f.destinationKey} onChange={(e) => set("destinationKey", e.target.value)}>
          {s.destinations.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
        </select>
      </div>
      {f.destinationKey === "OTHER" && (
        <>
          <div><label className={label} htmlFor="p-dn">{f.inbound ? "Name of the place" : "Destination name"}</label><input id="p-dn" className={input} value={f.destinationName} onChange={(e) => set("destinationName", e.target.value)} aria-describedby="e-destinationName" />{err("destinationName")}</div>
          <div><label className={label} htmlFor="p-mi">Road miles</label><input id="p-mi" inputMode="numeric" className={input} value={f.miles} onChange={(e) => set("miles", e.target.value.replace(/\D/g, ""))} /></div>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={label} htmlFor="p-zone">{f.inbound ? "Going to" : "Leaving from"} (postcode sector)</label><input id="p-zone" className={input} value={f.originZone} maxLength={5} onChange={(e) => set("originZone", e.target.value.toUpperCase())} aria-describedby="e-originZone" />{err("originZone")}</div>
        <div><label className={label} htmlFor="p-when">Departure date and time</label><input id="p-when" type="datetime-local" className={input} value={f.departureAt} onChange={(e) => set("departureAt", e.target.value)} aria-describedby="e-departureAt" />{err("departureAt")}</div>
        <div><label className={label} htmlFor="p-seats">Seats offered</label><input id="p-seats" inputMode="numeric" className={input} value={f.totalSeats} onChange={(e) => set("totalSeats", e.target.value.replace(/\D/g, ""))} aria-describedby="e-totalSeats" />{err("totalSeats")}</div>
        <div><label className={label} htmlFor="p-toll">Tolls in pounds (if any)</label><input id="p-toll" inputMode="decimal" className={input} value={f.toll} onChange={(e) => set("toll", e.target.value)} /></div>
      </div>
      <div role="status" className="rounded-xl bg-sky-50 p-3 text-slate-900">
        Most you can ask: <strong>{gbp(cap)}</strong> per seat. ({miles} miles x {s.ratePencePerMile}p + tolls, shared between {f.totalSeats || 0} seats.)
      </div>
      <div><label className={label} htmlFor="p-ask">Cost share per seat in pounds</label><input id="p-ask" inputMode="decimal" className={input} value={f.asked} onChange={(e) => set("asked", e.target.value)} aria-describedby="e-askedPence" />{err("askedPence")}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={label} htmlFor="p-lug">Luggage allowed</label><select id="p-lug" className={input} value={f.luggage} onChange={(e) => set("luggage", e.target.value)}>{s.luggage.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select></div>
        <div><label className={label} htmlFor="p-veh">Vehicle</label><input id="p-veh" className={input} value={f.vehicle} onChange={(e) => set("vehicle", e.target.value)} /></div>
      </div>
      <div><label className={label} htmlFor="p-wa">Your WhatsApp number</label><input id="p-wa" type="tel" autoComplete="tel" className={input} value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} aria-describedby="p-wa-h e-whatsapp" /><p id="p-wa-h" className="mt-1 text-sm text-slate-700">Only signed in members can open a chat with you. It is never shown on the page.</p>{err("whatsapp")}</div>
      <div className="rounded-xl border-2 border-amber-600 bg-amber-50 p-3">
        <label className="flex cursor-pointer items-start gap-3 text-slate-900">
          <input type="checkbox" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-top-bar" aria-describedby="e-consent" />
          <span><strong>Statutory Carpooling Consent.</strong> {s.consent}</span>
        </label>
        {err("consent")}
      </div>
      {errs.form && <p role="alert" className="font-semibold text-red-800">{errs.form}</p>}
      <button type="submit" disabled={busy} className="press min-h-12 rounded-full bg-top-bar px-8 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-60">{busy ? "Posting..." : "Post Ride"}</button>
    </form>
  );
}

export function MyRides({ apiBase }: { apiBase: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to manage your rides">
      {() => <List apiBase={apiBase} />}
    </HubGate>
  );
}

function List({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<Ride[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => getMyRides(apiBase).then((r) => setItems(r.items)).catch(() => setError("Could not load your rides.")), [apiBase]);
  useEffect(() => void load(), [load]);
  async function act(ref: string, body: object) {
    try {
      await patchRide(apiBase, ref, body);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not update.");
    }
  }
  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!items) return <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />;
  return (
    <div className="space-y-4">
      <Link href="/travel/rides/new" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white">Post a new ride</Link>
      {items.length === 0 && <p className="text-slate-700">You have not posted a ride yet.</p>}
      <ul role="list" className="space-y-3">
        {items.map((r) => (
          <li key={r.ref}>
            <RideCard apiBase={apiBase} r={r} mine />
            {r.status === "ACTIVE" && (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={r.seatsAvailable <= 0} onClick={() => void act(r.ref, { seatsAvailable: r.seatsAvailable - 1 })} className="press min-h-12 rounded-full px-5 font-semibold ring-1 ring-slate-400 disabled:opacity-40">A seat was taken</button>
                <button type="button" onClick={() => void act(r.ref, { status: "COMPLETED" })} className="press min-h-12 rounded-full px-5 font-semibold ring-1 ring-slate-400">Mark completed</button>
                <button type="button" onClick={() => void act(r.ref, { status: "CANCELLED" })} className="press min-h-12 rounded-full px-5 font-semibold text-red-800 ring-1 ring-red-300">Cancel ride</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
