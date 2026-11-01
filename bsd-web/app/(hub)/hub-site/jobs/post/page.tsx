import type { Metadata } from "next";
import PostWizard from "@/components/jobs/PostWizard";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Post a Vacancy | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Post a Vacancy</h1>
      <p className="mt-2 text-slate-700">Find Local Talent. Post Jobs for Free. Pay must meet the National Minimum Wage.</p>
      <div className="mt-6"><PostWizard apiBase={publicApiBase()} /></div>
    </main>
  );
}
