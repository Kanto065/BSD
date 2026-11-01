import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JobActions from "@/components/jobs/JobActions";
import { Badges } from "@/components/jobs/JobCard";
import { publicApiBase } from "@/lib/api";
import { CATEGORY_LABEL, FEED, TRACK_LABEL, hoursLabel, jobById, pounds } from "@/lib/jobs-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Job | BayConnect" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await jobById(id);
  if (!res.ok) notFound();
  const j = res.data;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/jobs#feed" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to opportunities</Link>
      <p className="mt-2 text-sm font-semibold text-slate-600">{j.employer.name}</p>
      <h1 className="font-heading text-3xl font-bold text-navy-shell">{j.title}</h1>
      <p className="mt-2 text-lg font-semibold text-slate-900">{pounds(j.payPence)} / Hr</p>
      <p className="text-slate-800">{j.shiftText} ({hoursLabel(j.hoursPerWeek)})</p>
      <p className="mt-1 text-sm text-slate-600">{TRACK_LABEL[j.track]} &middot; {CATEGORY_LABEL[j.category] ?? j.category} &middot; {j.postcodeDistrict}</p>
      <div className="mt-3"><Badges job={j} /></div>
      <p className="mt-4 whitespace-pre-line text-slate-900">{j.description}</p>
      <div className="mt-6"><JobActions apiBase={publicApiBase()} jobId={j.id} /></div>
      <p className="mt-6 text-xs text-slate-600">{FEED.gdpr}</p>
    </main>
  );
}
