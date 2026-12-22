import type { Metadata } from "next";
import Link from "next/link";
import { ConsentForm } from "@/components/housing/HousingExtras";
import { publicApiBase } from "@/lib/api";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sublet Consent and Lead Swap Form | BayConnect Housing" };

export default async function Page() {

  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 sm:px-6">
      <Link href="/housing" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Housing</Link>
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Sublet Consent and Lead Swap Form</h1>
      <ConsentForm apiBase={publicApiBase()} />
    </main>
  );
}
