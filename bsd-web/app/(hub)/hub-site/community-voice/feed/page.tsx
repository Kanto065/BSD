import type { Metadata } from "next";
import Link from "next/link";
import VoiceCardView from "@/components/voice/VoiceCardView";
import { ALERT_ICON, FEED, voiceFeed } from "@/lib/voice-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Neighbourhood Feed | BayConnect Community Voice" };

const pill = (on: boolean) => `press inline-flex min-h-12 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ sector?: string }> }) {
  const sp = await searchParams;
  const sector = /^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(sp.sector ?? "") ? sp.sector!.toUpperCase() : undefined;
  const res = await voiceFeed(sector);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/community-voice" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Community Voice</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy-shell">{FEED.title}</h1>
      <p className="mt-2 text-slate-800">{FEED.tagline}</p>
      <ul role="list" className="mt-4 flex gap-2 overflow-x-auto pb-2">
        <li><Link href="/community-voice/feed" className={pill(!sector)}>All areas</Link></li>
        {FEED.areas.map((a) => <li key={a}><Link href={`/community-voice/feed?sector=${a}`} className={pill(sector === a)}>{a === "SA14" ? "SA14–SA34" : a}</Link></li>)}
      </ul>

      <section aria-labelledby="alerts" className="mt-6">
        <h2 id="alerts" className="font-heading text-2xl font-bold text-navy-shell">{FEED.alerts}</h2>
        <ul role="list" className="mt-3 space-y-2">
          {res.ok && res.data.alerts.map((a) => (
            <li key={a.id} className="rounded-xl border border-slate-200 bg-white p-4"><span className="font-semibold text-navy-shell">{ALERT_ICON[a.kind]}</span> ({a.sector}): {a.text}</li>
          ))}
          {res.ok && res.data.alerts.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">No local alerts right now.</li>}
        </ul>
        <p className="mt-2 text-sm text-slate-700">{FEED.note}</p>
      </section>

      <section aria-labelledby="exchange" className="mt-8">
        <h2 id="exchange" className="font-heading text-2xl font-bold text-navy-shell">{FEED.exchange}</h2>
        <div className="mt-3 space-y-3">
          {res.ok && res.data.help.map((h) => (
            <div key={h.ref}>
              <p className="text-sm font-semibold text-teal-900">{h.helpKind === "OFFER" ? "Offering help" : "Looking for advice or help"}</p>
              <VoiceCardView c={h} />
              {h.link && <Link href={h.link.href} className="mt-1 inline-flex min-h-12 items-center font-semibold text-top-bar underline">{h.link.label} Link</Link>}
            </div>
          ))}
          {res.ok && res.data.help.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">No help posts in this area yet.</p>}
          {!res.ok && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">The feed could not be loaded. Please try again shortly.</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/community-voice/ask?type=HELP&kind=OFFER" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Offer Help</Link>
          <Link href="/community-voice/ask?type=HELP&kind=REQUEST" className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-6 font-semibold text-navy-shell hover:bg-slate-50">Request Small Advice / Help</Link>
        </div>
      </section>
    </main>
  );
}
