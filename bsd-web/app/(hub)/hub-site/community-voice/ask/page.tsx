import type { Metadata } from "next";
import Link from "next/link";
import AskWizard from "@/components/voice/AskWizard";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ask the Community | BayConnect" };

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; kind?: string }> }) {
  const { type, kind } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Community Voice</Link>
      <h1 className="mt-2 mb-6 font-heading text-3xl font-bold text-navy-shell">Ask Community A Question</h1>
      <AskWizard apiBase={publicApiBase()} initialType={type} initialKind={kind} />
    </main>
  );
}
