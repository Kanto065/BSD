"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import ContributionPoints from "@/components/impact/ContributionPoints";
import { card, field, label } from "@/components/hub/ui";
import { GUARD_TEXT, hoursLabel, impact, verifyUrl, visitText, type Me } from "@/lib/impact";

export default function Dashboard({ apiBase }: { apiBase: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to open your volunteer dashboard">
      {() => <Inner apiBase={apiBase} />}
    </HubGate>
  );
}

const STATUS: Record<string, string> = { ACCEPTED: "Accepted", PENDING: "Waiting for review", APPROVED: "Counted", REJECTED: "Not counted" };

function Inner({ apiBase }: { apiBase: string }) {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [claim, setClaim] = useState({ date: "", minutes: "", note: "" });
  const [claimMsg, setClaimMsg] = useState("");
  const [here, setHere] = useState("");
  const load = useCallback(() => impact.me(apiBase).then(setMe).catch(() => setError("Could not load your dashboard.")), [apiBase]);
  useEffect(() => void load(), [load]);
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      setError("");
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong.");
    }
  };

  if (error && !me) return <p role="alert" className="text-red-700">{error}</p>;
  if (!me) return <div aria-busy="true" className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />;
  if (!me.joined) {
    return (
      <div className={card}>
        <h2 className="font-heading text-xl font-bold text-navy-shell">Join as a Volunteer</h2>
        <p className="mt-2 text-slate-800">It is free and flexible. Your postcode sector is the only place ever shown on the public board.</p>
        <button type="button" onClick={() => void run(() => impact.join(apiBase))} className="press mt-4 min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white">Join as a Volunteer</button>
        {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      </div>
    );
  }
  const g = me.guard;
  const pct = Math.min(100, Math.round((g.hours / g.limit) * 100));
  // The phone's position goes to the API for one comparison with the task's place. Nothing keeps it.
  const checkInHere = (opportunityId: string) => {
    setHere("Finding your location...");
    navigator.geolocation?.getCurrentPosition(
      (p) => void impact.checkinHere(apiBase, { opportunityId, lat: p.coords.latitude, lng: p.coords.longitude })
        .then((r) => { setHere(visitText(r)); return load(); })
        .catch((e) => setHere(e instanceof ApiError ? e.message : "Could not check in.")),
      () => setHere("Location access disabled. Scan the QR code at the location instead."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  return (
    <div className="space-y-5">
      {error && <p role="alert" className="font-semibold text-red-800">{error}</p>}
      <section className={card} aria-label="Summary">
        <p className="text-lg font-semibold text-navy-shell">Logged Hours: {hoursLabel(me.hours)} {me.tier ? `(${me.tier.charAt(0)}${me.tier.slice(1).toLowerCase()} Tier)` : ""}</p>
        <p className="mt-1 text-slate-800">Earned References: {me.references.length} UK Reference{me.references.length === 1 ? "" : "s"} Unlocked{me.next ? ` | ${me.next.remainingHours} more hours to ${me.next.tier.toLowerCase()}` : ""}</p>
        <p className="mt-1 text-slate-800">Time Bank: {me.timeBank.available} credit{me.timeBank.available === 1 ? "" : "s"} available</p>
        {!!me.badges?.length && <p className="mt-1 text-slate-800">Earned Badges: {me.badges.join(", ")}</p>}
        {!!me.month?.rank && <p className="mt-1 text-slate-800">My Personal Ranking: #{me.month.rank} this month with {me.month.hours} hours (only you see this)</p>}
        <ContributionPoints apiBase={apiBase} className="mt-1 text-slate-800" />
        <div className="mt-3">
          <p className="font-semibold text-slate-900">Visa Safety Bar: {g.hours} / {g.limit} Hours Used This Week</p>
          <div role="progressbar" aria-label="Weekly hours" aria-valuemin={0} aria-valuemax={g.limit} aria-valuenow={g.hours} className="mt-1 h-3 overflow-hidden rounded-full bg-slate-300">
            <div className={`h-full ${g.status === "LOCKED" ? "bg-red-700" : g.status === "AMBER" ? "bg-amber-600" : "bg-top-bar"}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-sm text-slate-800">{g.tracked ? GUARD_TEXT[g.status] : "The weekly limit check is for verified students in term time."} (Jobs {g.jobHours}h + volunteering {g.volunteerHours}h)</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/volunteer/checkin" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-5 font-semibold text-white">Start Field Task (QR Check-in)</Link>
          <Link href="/volunteer/skills" className="press inline-flex min-h-12 items-center rounded-full px-5 font-semibold text-top-bar ring-2 ring-top-bar">Skill Barter</Link>
        </div>
        <label className="mt-4 flex min-h-12 items-center gap-3 font-semibold text-slate-900">
          <input type="checkbox" className="h-6 w-6 accent-top-bar" checked={me.leaderboard} onChange={(e) => void run(() => impact.patch(apiBase, { leaderboard: e.target.checked }))} />
          Show me on the monthly board (zone and hours only, never my name)
        </label>
        <label className="flex min-h-12 items-center gap-3 font-semibold text-slate-900">
          <input type="checkbox" className="h-6 w-6 accent-top-bar" checked={!!me.publicName} onChange={(e) => void run(() => impact.patch(apiBase, { publicName: e.target.checked }))} />
          Show my full name when an employer checks my reference ID (off shows initials)
        </label>
      </section>

      <section className={card} aria-labelledby="refs-h">
        <h2 id="refs-h" className="font-heading text-xl font-bold text-navy-shell">Your references</h2>
        {me.references.length === 0 ? <p className="mt-2 text-slate-700">Your first certificate unlocks at 10 approved hours.</p> : (
          <ul role="list" className="mt-2 space-y-2">
            {me.references.map((r) => (
              <li key={r.code} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-900">{r.tier.charAt(0)}{r.tier.slice(1).toLowerCase()} | {r.hours}h | {r.code}</span>
                <span className="flex flex-wrap gap-2">
                  <Link href={`/volunteer/letter/${r.code}`} className="press inline-flex min-h-12 items-center rounded-full px-4 font-semibold text-top-bar ring-2 ring-top-bar">Download Reference (PDF)</Link>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`My verified BayConnect volunteer reference: ${verifyUrl(r.code)}`)}`} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-12 items-center rounded-full px-4 font-semibold text-top-bar ring-2 ring-top-bar">Share via WhatsApp</a>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-labelledby="claim-h">
        <h2 id="claim-h" className="font-heading text-xl font-bold text-navy-shell">Log hours without a QR code</h2>
        <p className="mt-1 text-sm text-slate-700">A BayConnect admin checks every claim before it counts.</p>
        <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(e) => {
          e.preventDefault();
          setClaimMsg("");
          void run(async () => {
            await impact.claim(apiBase, { date: claim.date, minutes: Math.round((parseFloat(claim.minutes) || 0) * 60), ...(claim.note ? { note: claim.note } : {}) });
            setClaim({ date: "", minutes: "", note: "" });
            setClaimMsg("Sent for review.");
          });
        }}>
          <div><label className={label} htmlFor="c-d">Date</label><input id="c-d" type="date" required value={claim.date} onChange={(e) => setClaim({ ...claim, date: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="c-h">Hours (for example 1.5)</label><input id="c-h" inputMode="decimal" required value={claim.minutes} onChange={(e) => setClaim({ ...claim, minutes: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="c-n">What you did</label><input id="c-n" maxLength={300} value={claim.note} onChange={(e) => setClaim({ ...claim, note: e.target.value })} className={field} /></div>
          <button type="submit" className="press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white sm:col-span-3 sm:w-fit">Send claim</button>
        </form>
        {claimMsg && <p role="status" className="mt-2 font-semibold text-emerald-900">{claimMsg}</p>}
      </section>

      <section className={card} aria-labelledby="log-h">
        <h2 id="log-h" className="font-heading text-xl font-bold text-navy-shell">Recent activity</h2>
        <p role="status" className="mt-2 font-semibold text-slate-900 empty:hidden">{here}</p>
        {me.logs.length === 0 ? <p className="mt-2 text-slate-700">Nothing yet. Pick a task from the feed.</p> : (
          <ul role="list" className="mt-2 divide-y divide-slate-200">
            {me.logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-slate-900">
                <span>{l.opportunity?.title ?? "Manual claim"} | {l.minutes ? `${(l.minutes / 60).toFixed(1)}h` : l.startedAt && !l.endedAt ? "in progress" : "-"} | {STATUS[l.status]}{l.decisionNote ? ` (${l.decisionNote})` : ""}</span>
                <span className="flex flex-wrap gap-2">
                {l.status === "ACCEPTED" && l.opportunity?.geo && <button type="button" onClick={() => checkInHere(l.opportunity!.id)} className="press min-h-12 rounded-full px-4 text-sm font-semibold text-top-bar ring-2 ring-top-bar">{l.startedAt ? "Check out by location" : "Check in by location"}</button>}
                {(l.status === "ACCEPTED" || l.status === "PENDING") && <button type="button" onClick={() => void run(() => impact.dropLog(apiBase, l.id))} className="press min-h-12 rounded-full px-4 text-sm font-semibold text-red-800 ring-1 ring-red-300">Remove</button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
