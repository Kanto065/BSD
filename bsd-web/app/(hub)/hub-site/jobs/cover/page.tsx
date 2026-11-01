import type { Metadata } from "next";
import Link from "next/link";
import { CoverBoard, CoverPost } from "@/components/jobs/JobsExtras";
import { apiGet, publicApiBase } from "@/lib/api";
import { COVER_COPY } from "@/lib/jobs-extras";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Emergency Shift Cover | BayConnect Jobs" };

export default async function Page() {
  const res = await apiGet<{ items: Parameters<typeof CoverBoard>[0]["items"] }>("/jobs/cover");
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 sm:px-6">
      <Link href="/jobs" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Jobs</Link>
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Emergency Shift Cover</h1>
      <p className="text-slate-800">{COVER_COPY.tagline}</p>
      <CoverBoard apiBase={publicApiBase()} items={res.ok ? res.data.items : []} />
      <CoverPost apiBase={publicApiBase()} />
    </main>
  );
}
