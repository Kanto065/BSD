import type { Metadata } from "next";
import Link from "next/link";
import { ProgressBar } from "@/components/voice/PetitionBits";
import { PETITION_RULES, PETITION_SCOPE_RULE, VOICE, threadPath, voicePetitions } from "@/lib/voice-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Civic Petitions | BayConnect" };

export default async function Page() {
  const res = await voicePetitions();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Community Voice</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy-shell">{VOICE.petitionTitle}</h1>
      <p className="mt-2 text-slate-700">{VOICE.petitionTagline}</p>
      <Link href="/community-voice/petitions/new" className="press mt-4 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Start Civic Petition</Link>
      <div className="mt-6 space-y-3">
        {res.ok && res.data.items.map((p) => (
          <article key={p.ref} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="font-heading text-lg font-bold text-navy-shell"><Link href={threadPath(p)} className="inline-flex min-h-12 items-center hover:underline">CIVIC PETITION: {p.title}</Link></h2>
            <p className="text-sm text-slate-700">Postcode Scope: {p.sector}{p.daysRemaining !== null && ` | Days Remaining: ${p.daysRemaining} Days`}</p>
            <div className="mt-2"><ProgressBar p={p} /></div>
          </article>
        ))}
        {res.ok && res.data.items.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No petitions are open yet.</p>}
        {!res.ok && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">Petitions could not be loaded. Please try again shortly.</p>}
      </div>
      <ul role="list" className="mt-6 space-y-1 text-sm text-slate-800">{PETITION_RULES.map((r) => <li key={r.at}>{r.text}</li>)}<li className="font-semibold">Rule: {PETITION_SCOPE_RULE}</li></ul>
    </main>
  );
}
