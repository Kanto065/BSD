import type { Metadata } from "next";
import PostWizard from "@/components/housing/PostWizard";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Post a Room or Sublet | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Post a Room/ Sublet Free</h1>
      <p className="mb-6 mt-2 text-slate-700">100% free, zero commission. Your phone number stays hidden.</p>
      <PostWizard apiBase={publicApiBase()} />
    </main>
  );
}
