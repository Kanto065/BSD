import type { Metadata } from "next";
import Link from "next/link";
import { PetitionForm } from "@/components/voice/PetitionBits";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Start a Civic Petition | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice/petitions" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to petitions</Link>
      <h1 className="mt-2 mb-6 font-heading text-3xl font-bold text-navy-shell">Start Civic Petition</h1>
      <PetitionForm apiBase={publicApiBase()} />
    </main>
  );
}
