import type { Metadata } from "next";
import Link from "next/link";
import MyClaims from "@/components/voice/MyClaims";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Lost & Found Chats | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice#lost-found" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Lost & Found</Link>
      <h1 className="mt-2 mb-6 font-heading text-3xl font-bold text-navy-shell">Lost & Found Chats</h1>
      <MyClaims apiBase={publicApiBase()} />
    </main>
  );
}
