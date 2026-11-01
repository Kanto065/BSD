import type { Metadata } from "next";
import Link from "next/link";
import MyVoice from "@/components/voice/MyVoice";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Voice | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Community Voice</Link>
      <h1 className="mt-2 mb-6 font-heading text-3xl font-bold text-navy-shell">My Voice</h1>
      <MyVoice apiBase={publicApiBase()} />
    </main>
  );
}
