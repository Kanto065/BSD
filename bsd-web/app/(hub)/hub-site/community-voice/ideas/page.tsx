import type { Metadata } from "next";
import Link from "next/link";
import IdeaList from "@/components/voice/IdeaList";
import { publicApiBase } from "@/lib/api";
import { IDEAS, voiceIdeas } from "@/lib/voice-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feedback & Ideas | BayConnect Community Voice" };

export default async function Page() {
  const res = await voiceIdeas();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Community Voice</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy-shell">{IDEAS.title}</h1>
      <p className="mt-2 text-slate-800">{IDEAS.purpose}</p>
      <p className="mt-1 text-sm text-slate-700">{IDEAS.interlock}</p>
      <Link href="/community-voice/ask?type=IDEA" className="press mt-4 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">{IDEAS.suggest}</Link>
      <div className="mt-6">
        {res.ok && res.data.items.length > 0 && <IdeaList apiBase={publicApiBase()} ideas={res.data.items} threshold={res.data.threshold} />}
        {res.ok && res.data.items.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No ideas yet. Be the first to suggest one.</p>}
        {!res.ok && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">Ideas could not be loaded. Please try again shortly.</p>}
      </div>
    </main>
  );
}
