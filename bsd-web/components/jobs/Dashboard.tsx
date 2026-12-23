"use client";

import { useCallback, useEffect, useState } from "react";
import { A } from "@/components/hub/ui";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { DASHBOARD, UKVI_DISCLAIMER, trackerLine } from "@/lib/jobs-api";

// Persona dashboard (master document 2.5): STUDENT, RESIDENT or EMPLOYER, chosen by the API from the member's badges and
// employer profile. Hours are self-reported. The tracker never claims the visa is secure.

type Week = { status: "SAFE" | "AMBER" | "LOCKED"; hours: number; remaining: number; limit: number; termTime: boolean; tracked: boolean };
type Entry = { id: string; workedAt: string; hours: number; source: "SELF" | "VOLUNTEER"; note: string | null };
type Me = {
  personas: ("STUDENT" | "RESIDENT" | "EMPLOYER")[];
  activeApplications: number;
  saved: number;
  cvScore: number | null;
  niReady: boolean;
  shareCodeReady: boolean;
  volunteerHours: number;
  student?: { week: Week };
  resident?: { newLocalJobs: number };
  employer?: { businessName: string; badge: string; activeVacancies: number; totalApplicants: number; fastResponder: boolean };
};

const panel = "rounded-2xl bg-canvas-light p-4 ring-1 ring-slate-200 sm:p-5";
const field = "min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const cta = "press inline-flex min-h-12 items-center justify-center rounded-full bg-top-bar px-5 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-60";
const BAR = { SAFE: "bg-status-green", AMBER: "bg-amber-600", LOCKED: "bg-red-700" } as const;

const tool = "press inline-flex min-h-12 items-center rounded-full bg-white px-4 text-sm font-semibold text-navy-shell ring-1 ring-inset ring-slate-300 hover:ring-top-bar";
const Tools = ({ items }: { items: [string, string][] }) => <div className="mt-4 flex flex-wrap gap-2">{items.map(([text, href]) => <A key={text} href={href} className={tool}>{text}</A>)}</div>;

function Tracker({ apiBase, initial }: { apiBase: string; initial: Week }) {
  const [week, setWeek] = useState<Week>(initial);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const [date, setDate] = useState(today);
  const [hours, setHours] = useState("");
  const [source, setSource] = useState<"SELF" | "VOLUNTEER">("SELF");

  const load = useCallback(() => apiCall<{ week: Week; entries: Entry[] }>(apiBase, "jobs/hours").then((r) => { setWeek(r.week); setEntries(r.entries); }).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await apiCall(apiBase, "jobs/hours", { method: "POST", body: { date, hours: Number(hours), source } });
      setHours("");
      await load();
    } catch (x) {
      setErr(x instanceof ApiError ? (x.fieldErrors.hours ?? x.fieldErrors.date ?? x.message) : "Something went wrong.");
    } finally { setBusy(false); }
  }
  async function remove(id: string) {
    await apiCall(apiBase, `jobs/hours/${id}`, { method: "DELETE" }).catch(() => undefined);
    await load();
  }

  const pct = Math.min(100, (week.hours / week.limit) * 100);
  return (
    <div className={panel}>
      <h3 className="font-heading text-sm font-bold tracking-wide text-navy-shell">{DASHBOARD.trackerTitle}</h3>
      <p className="mt-1 text-sm font-semibold text-slate-700">{DASHBOARD.badgeWording}: {week.hours}/{week.limit} Hours Logged This Week</p>
      <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={week.limit} aria-valuenow={week.hours} aria-label="Hours logged this week">
        <div className={`h-full ${BAR[week.status]}`} style={{ width: `${pct}%` }} />
      </div>
      <p role="status" className="mt-2 text-base font-semibold text-slate-900">
        {week.hours} / {week.limit} Hours Used This Week{week.termTime ? " (Term-Time Mode Active)" : ""}
      </p>
      <p className={`mt-1 text-base font-semibold ${week.status === "LOCKED" ? "text-red-800" : week.status === "AMBER" ? "text-amber-900" : "text-emerald-900"}`}>{trackerLine(week)}</p>

      <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-semibold text-slate-800">Day worked
          <input type="date" required max={today} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>
        <label className="text-sm font-semibold text-slate-800">Hours
          <input type="number" required min="0.25" max="24" step="0.25" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} className={field} />
        </label>
        <label className="text-sm font-semibold text-slate-800">Type
          <select value={source} onChange={(e) => setSource(e.target.value as "SELF" | "VOLUNTEER")} className={field}>
            <option value="SELF">Work</option>
            <option value="VOLUNTEER">Volunteering</option>
          </select>
        </label>
        <button type="submit" disabled={busy} className={cta}>Log hours</button>
      </form>
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}

      {entries.length > 0 && (
        <ul role="list" className="mt-4 divide-y divide-slate-200 text-sm">
          {entries.slice(0, 8).map((e) => (
            <li key={e.id} className="flex min-h-12 items-center justify-between gap-3">
              <span>{new Date(e.workedAt).toLocaleDateString("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" })}: {e.hours}h ({e.source === "VOLUNTEER" ? "Volunteering" : "Work"})</span>
              <button type="button" onClick={() => remove(e.id)} className="press min-h-12 px-3 font-semibold text-red-800 underline">Remove</button>
            </li>
          ))}
        </ul>
      )}
      <Tools items={[["Share Code Vault", "/jobs/vault"], ["NI Number Setup", "https://www.gov.uk/apply-national-insurance-number"], ["Term vs. Vacation Guide", "/jobs/training/guides/term-vs-vacation"]]} />
      <p className="mt-4 text-xs leading-relaxed text-slate-700">{UKVI_DISCLAIMER}</p>
    </div>
  );
}

function Body({ apiBase }: { apiBase: string }) {
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { apiCall<Me>(apiBase, "jobs/me").then(setMe).catch(() => setFailed(true)); }, [apiBase]);
  if (failed) return <p role="alert" className="text-red-700">Could not load your dashboard. Please try again.</p>;
  if (!me) return <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />;
  return (
    <div className="space-y-4">
      {me.student && <Tracker apiBase={apiBase} initial={me.student.week} />}
      {me.resident && (
        <div className={panel}>
          <h3 className="font-heading text-sm font-bold tracking-wide text-navy-shell">{DASHBOARD.residentTitle}</h3>
          <p className="mt-2 text-base text-slate-900">Recommended Local Jobs: {me.resident.newLocalJobs} New | ATS CV Status: {me.cvScore === null ? "Not started" : `${me.cvScore}% Score`} | {me.niReady && me.shareCodeReady ? "NI & Share Code Ready" : me.niReady ? "NI Ready" : me.shareCodeReady ? "Share Code Ready" : "NI & Share Code not saved"} | Active Applications: {me.activeApplications}</p>
          <Tools items={[["Build ATS CV", "/jobs/cv"], ["View Matched Jobs", "/jobs#feed"], ["Connect Volunteer Hours", "/volunteer"]]} />
        </div>
      )}
      {me.student && !me.resident && (me.activeApplications > 0 || me.saved > 0) && (
        <p className="text-base text-slate-900">Active Applications: {me.activeApplications} | Saved: {me.saved}</p>
      )}
      {me.employer && (
        <div className={panel}>
          <h3 className="font-heading text-sm font-bold tracking-wide text-navy-shell">{DASHBOARD.employerTitle}</h3>
          <p className="mt-2 text-base text-slate-900">Active Vacancies: {me.employer.activeVacancies} | Total Applicants: {me.employer.totalApplicants}</p>
          {me.employer.fastResponder && <p className="mt-2 text-base text-slate-900">SLA Rating: Fast Responder (24h)</p>}
          <Tools items={[["Post a New Job Vacancy (3-Step Quick Wizard - Free)", "/jobs/post"], ["Manage Applicants", "/jobs/employer"]]} />
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ apiBase }: { apiBase: string }) {
  return (
    <section id="dashboard" aria-labelledby="dash-h" className="scroll-mt-24">
      <h2 id="dash-h" className="font-heading text-2xl font-bold text-navy-shell">{DASHBOARD.title}</h2>
      <div className="mt-4"><HubGate apiBase={apiBase} title="Sign in to see your dashboard" folded>{() => <Body apiBase={apiBase} />}</HubGate></div>
    </section>
  );
}

