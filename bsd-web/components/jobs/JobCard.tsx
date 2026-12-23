import Link from "next/link";
import JobCardActions from "@/components/jobs/JobCardActions";
import { publicApiBase } from "@/lib/api";
import { BADGE_LABEL, FAST_RESPONDER_LABEL, TRACK_LABEL, VISA_SAFE_LABEL, hoursLabel, pounds, type JobItem } from "@/lib/jobs-api";

// One vacancy in the feed. Badges are real data: the employer badge is set by the team, 20h Visa Safe is computed from
// the hours, Fast Responder from real response times. The travel estimator line is left out (no transport data source).
// Employers do not upload a logo, so the first letters of the business name stand in its place.

const pill = "inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold";
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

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
    <li className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-navy-shell font-heading font-bold text-white">{initials(job.employer.name)}</span>
        <div className="min-w-0">
          <h3 className="font-heading text-lg font-bold leading-snug text-navy-shell">
            <Link href={`/jobs/${job.id}`} className="hover:underline focus-visible:outline-top-bar">{job.title}</Link>
          </h3>
          <p className="text-sm text-slate-700">{job.employer.name} ({job.postcodeDistrict})</p>
        </div>
      </div>
      <p className="mt-3 text-slate-900"><span className="font-semibold">{pounds(job.payPence)} / Hr</span>{job.track !== "VOLUNTEER_GIG" && <span className="text-sm"> (UK Min. Wage Enforced)</span>}</p>
      <p className="text-sm text-slate-700">{job.shiftText} ({hoursLabel(job.hoursPerWeek)}) &middot; {TRACK_LABEL[job.track]}</p>
      <div className="mt-2"><Badges job={job} /></div>
      <div className="mt-auto"><JobCardActions apiBase={publicApiBase()} jobId={job.id} title={job.title} /></div>
    </li>
  );
}
