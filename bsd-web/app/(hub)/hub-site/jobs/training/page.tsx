import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { tile } from "@/components/care/ui";
import { CourseCard } from "@/components/jobs/CourseCard";
import { TRAINING_CHIPS, TRAINING_HEAD, trainingList } from "@/lib/jobs-api";
import { JOB_GUIDES } from "@/lib/jobs-guides";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Skills & Training | BayConnect" };

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const cat = TRAINING_CHIPS.some((c) => c.key === category) ? category : undefined;
  const res = await trainingList(cat);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">{TRAINING_HEAD.title}</h1>
      <p className="mt-2 text-slate-700">{TRAINING_HEAD.tagline}</p>
      <p className="mt-1 text-sm text-slate-600">{TRAINING_HEAD.powered}</p>
      <ul role="list" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
        {TRAINING_CHIPS.map((c) => {
          const on = (cat ?? "") === c.key;
          return (
            <li key={c.key}>
              <Link href={c.key ? `/jobs/training?category=${c.key}` : "/jobs/training"} aria-current={on ? "page" : undefined}
                className={`press inline-flex min-h-12 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-slate-300"}`}>{c.label}</Link>
            </li>
          );
        })}
      </ul>
      {res.ok && res.data.items.length > 0 ? (
        <ul role="list" className="mt-6 grid gap-4 md:grid-cols-2">{res.data.items.map((c) => <CourseCard key={c.id} c={c} />)}</ul>
      ) : (
        <p role="status" className="mt-6 rounded-xl bg-white p-4 text-slate-700 ring-1 ring-slate-200">{res.ok ? "No courses are listed here yet." : "Courses could not be loaded just now."}</p>
      )}
      <h2 className="mt-10 font-heading text-2xl font-bold text-navy-shell">Self-Help Guides</h2>
      <ul role="list" className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
        {JOB_GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/jobs/training/guides/${g.slug}`} className={`${tile} hover:border-top-bar`}>
              <span className="min-w-0 font-semibold text-navy-shell">{g.title}<span className="block text-sm font-normal text-slate-600">{g.summary}</span></span>
              <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <p role="note" className="mt-8 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-slate-900">{TRAINING_HEAD.notice}</p>
    </main>
  );
}
