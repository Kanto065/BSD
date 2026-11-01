import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SignPanel } from "@/components/voice/PetitionBits";
import { publicApiBase } from "@/lib/api";
import { SITES } from "@/lib/site";
import { MILESTONE_RULES, PETITION_SCOPE_RULE, voicePetition } from "@/lib/voice-api";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await voicePetition((await params).ref);
  return { title: r.ok ? `${r.data.title} | BayConnect Petitions` : "Petitions | BayConnect" };
}

export default async function Page({ params }: Props) {
  const res = await voicePetition((await params).ref);
  if (!res.ok) {
    if (res.reason === "not_found") notFound();
    return <main className="mx-auto max-w-3xl px-4 py-10"><p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">This petition could not be loaded. Please try again shortly.</p></main>;
  }
  const p = res.data;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/community-voice/petitions" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">All petitions</Link>
      <article className="mt-2 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <p className="text-sm font-semibold text-top-bar">CIVIC PETITION {p.refLabel}</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-navy-shell">{p.title}</h1>
        <p className="mt-1 text-sm text-slate-700">Postcode Scope: {p.sector}{p.daysRemaining !== null && ` | Days Remaining: ${p.daysRemaining} Days`}{p.author && ` | Started by ${p.author.name}`}</p>
        <p className="mt-4 whitespace-pre-line text-slate-800">{p.body}</p>
        <div className="mt-5"><SignPanel apiBase={publicApiBase()} petition={p} origin={SITES.hub.origin} /></div>
        {p.eligibleForSubmission && <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-900">This petition is eligible for formal submission to the local council.</p>}
        <ul role="list" className="mt-5 space-y-1 text-sm text-slate-800">{MILESTONE_RULES.map((r) => <li key={r}>{r}</li>)}<li className="font-semibold">Rule: {PETITION_SCOPE_RULE}</li></ul>
      </article>
    </main>
  );
}
