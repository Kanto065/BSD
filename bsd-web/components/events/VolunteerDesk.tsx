"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { VOLUNTEER, type MyVolunteer, type VolRole } from "@/lib/events";
import { Qr } from "@/components/events/TicketView";

// Browse open volunteer roles, sign up, and keep the code to show the organiser. Hours credited so far are real ledger totals.

const btn = "press min-h-12 rounded-full px-5 text-sm font-semibold";

export default function VolunteerDesk({ apiBase, roles }: { apiBase: string; roles: VolRole[] }) {
  return (
    <div>
      <ul role="list" className="space-y-3">
        {roles.map((r) => (
          <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-navy-shell">{r.title} ({r.minutes} min)</p>
            {r.event && <p className="text-sm text-slate-700"><Link href={`/events/${r.event.ref}`} className="underline">{r.event.title}</Link> · {new Date(r.event.startsAt).toLocaleDateString("en-GB")} · {r.event.postcodeDistrict}</p>}
            {r.details && <p className="text-sm text-slate-800">{r.details}</p>}
            <p className="text-sm text-slate-700">{r.left} of {r.slots} places left</p>
          </li>
        ))}
        {roles.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No open volunteer roles right now.</li>}
      </ul>
      <h2 className="mt-8 font-heading text-2xl font-bold text-navy-shell">My volunteering</h2>
      <HubGate apiBase={apiBase} title="Sign in to volunteer">{() => <Mine apiBase={apiBase} roles={roles} />}</HubGate>
    </div>
  );
}

function Mine({ apiBase, roles }: { apiBase: string; roles: VolRole[] }) {
  const [mine, setMine] = useState<MyVolunteer | null>(null);
  const [note, setNote] = useState("");
  const load = useCallback(() => apiCall<MyVolunteer>(apiBase, "events/volunteer/mine").then(setMine).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);
  async function signup(id: string) {
    setNote("");
    try {
      await apiCall(apiBase, `events/volunteer-roles/${id}/signup`, { method: "POST" });
      await load();
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Could not sign up.");
    }
  }
  const taken = new Set(mine?.items.map((m) => m.roleId));
  return (
    <div className="mt-3 space-y-3">
      <p className="text-slate-800">{VOLUNTEER.howTo}</p>
      {mine && <p className="font-semibold text-navy-shell">Verified hours so far: {mine.hours} ({mine.credits} credits)</p>}
      {note && <p role="alert" className="text-sm font-medium text-red-800">{note}</p>}
      {roles.filter((r) => !taken.has(r.id)).map((r) => <button key={r.id} type="button" onClick={() => signup(r.id)} className={`${btn} mr-2 bg-top-bar text-white hover:bg-navy-shell`}>Sign up: {r.title}</button>)}
      <ul role="list" className="space-y-2">
        {mine?.items.map((m) => (
          <li key={m.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
            <span className="font-semibold text-navy-shell">{m.role}</span> at {m.event.title} · {m.checkedIn ? "Checked in, hours credited" : <>Your code: <strong className="font-mono text-base">{m.code}</strong></>}
            {!m.checkedIn && <Qr text={m.code} label={`Volunteer check-in QR for ${m.code}`} className="mt-2 max-w-[160px]" />}
          </li>
        ))}
      </ul>
    </div>
  );
}
