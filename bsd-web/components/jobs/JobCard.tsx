import Link from "next/link";
import { BADGE_LABEL, FAST_RESPONDER_LABEL, FEED, TRACK_LABEL, VISA_SAFE_LABEL, hoursLabel, pounds, type JobItem } from "@/lib/jobs-api";

// One vacancy in the feed. Badges are real data: the employer badge is set by the team, 20h Visa Safe is computed from
// the hours, Fast Responder from real response times. The travel estimator line is left out (no transport data source).

const pill = "inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold";

export function Badges({ job }: { job: JobItem }) {
  const b = job.employer.badge;
  return (
    <ul role="list" className="flex flex-wrap gap-1.5">
      {b !== "NONE" && <li className={`${pill} bg-emerald-100 text-emerald-900`}>{BADGE_LABEL[b]}</li>}
      {job.visaSafe && <li className={`${pill} bg-sky-100 text-sky-900`}>{VISA_SAFE_LABEL}</li>}
      {job.employer.fastResponder && <li className={`${pill} bg-amber-100 text-amber-900`}>{FAST_RESPONDER_LABEL}</li>}
    </ul>
  );
}

export default function JobCard({ job }: { job: JobItem }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-slate-600">{job.employer.name}</p>
      <h3 className="mt-1 font-heading text-lg font-bold text-navy-shell">
        <Link href={`/jobs/${job.id}`} className="hover:underline focus-visible:outline-top-bar">{job.title}</Link>
      </h3>
      <p className="mt-1 text-base font-semibold text-slate-900">{pounds(job.payPence)} / Hr</p>
      <p className="text-sm text-slate-700">{job.shiftText} ({hoursLabel(job.hoursPerWeek)})</p>
      <p className="mt-1 text-sm text-slate-600">{TRACK_LABEL[job.track]} &middot; {job.postcodeDistrict}</p>
      <div className="mt-2"><Badges job={job} /></div>
      <p className="mt-2 text-xs text-slate-600">{FEED.gdpr}</p>
      <Link href={`/jobs/${job.id}`} className="press mt-3 inline-flex min-h-12 items-center rounded-full bg-top-bar px-5 text-base font-semibold text-white hover:bg-navy-shell">
        View and apply
      </Link>
    </li>
  );
}
