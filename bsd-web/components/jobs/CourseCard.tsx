import Link from "next/link";
import { TRAINING_CATEGORY_LABEL, TRAINING_HEAD, type Course } from "@/lib/jobs-api";

export function CourseCard({ c }: { c: Course }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-slate-600">{c.provider} &middot; {TRAINING_CATEGORY_LABEL[c.category] ?? c.category}</p>
      <h3 className="mt-1 font-heading text-lg font-bold text-navy-shell">{c.title}</h3>
      <p className="mt-1 text-slate-800">{c.summary}</p>
      {c.eligibility && <p className="mt-1 text-sm text-slate-700">Eligibility: {c.eligibility}</p>}
      <p className="mt-1 text-sm font-semibold text-slate-900">Status: {c.open ? "Open" : "Closed"}</p>
      <a href={c.applyUrl} target="_blank" rel="noopener noreferrer" className="press mt-3 inline-flex min-h-12 items-center rounded-full bg-top-bar px-5 font-semibold text-white hover:bg-navy-shell">
        {TRAINING_HEAD.apply} &rarr;
      </a>
      <Link href="/community-voice/ask" className="press mt-1 flex min-h-12 w-fit items-center text-sm font-semibold text-top-bar underline">Ask the community about this course</Link>
    </li>
  );
}
