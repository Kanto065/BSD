import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ClaimPanel from "@/components/voice/ClaimPanel";
import ThreadView from "@/components/voice/ThreadView";
import { publicApiBase } from "@/lib/api";
import { SITES } from "@/lib/site";
import { voiceThread } from "@/lib/voice-api";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await voiceThread((await params).ref);
  return { title: r.ok ? `${r.data.title} | BayConnect Community Voice` : "Community Voice | BayConnect" };
}

export default async function Page({ params }: Props) {
  const res = await voiceThread((await params).ref);
  if (!res.ok) {
    if (res.reason === "not_found") notFound();
    return <main className="mx-auto max-w-3xl px-4 py-10"><p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">This discussion could not be loaded. Please try again shortly.</p></main>;
  }
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/community-voice#qa" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to discussions</Link>
      <ThreadView thread={res.data} apiBase={publicApiBase()} origin={SITES.hub.origin} />
      {res.data.type === "FOUND" && res.data.status === "ACTIVE" && <ClaimPanel apiBase={publicApiBase()} refNo={res.data.ref} />}
    </main>
  );
}
