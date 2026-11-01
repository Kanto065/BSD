import type { Metadata } from "next";
import Link from "next/link";
import { Vault } from "@/components/jobs/JobsExtras";
import { publicApiBase } from "@/lib/api";
import { VAULT_COPY } from "@/lib/jobs-extras";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Right to Work Vault | BayConnect Jobs" };

export default async function Page() {

  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 sm:px-6">
      <Link href="/jobs" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Jobs</Link>
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Right to Work Vault</h1>
      <p className="text-slate-800">{VAULT_COPY.note}</p>
      <Vault apiBase={publicApiBase()} />
    </main>
  );
}
