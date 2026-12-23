import type { Metadata } from "next";
import Link from "next/link";
import VoiceForm from "@/components/events/VoiceForm";
import { apiGet, publicApiBase } from "@/lib/api";
import { HERITAGE, type HeritageItem } from "@/lib/events";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Community Stories & Heritage | BayConnect Events" };

export default async function Page() {
  const [h, v] = await Promise.all([
    apiGet<{ items: HeritageItem[]; showingToday: boolean }>("/events/heritage"),
    apiGet<{ items: { id: string; message: string; sector: string }[] }>("/events/voices"),
  ]);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/events" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Events</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy-shell">{HERITAGE.title}</h1>
      <p className="mt-2 text-slate-800">{HERITAGE.tagline}</p>
      <h2 className="mt-8 font-heading text-2xl font-bold text-navy-shell">{HERITAGE.today}</h2>
      <ul role="list" className="mt-3 space-y-3">
        {h.ok && h.data.items.map((i) => <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-700">{i.day}/{i.month}{i.year ? `/${i.year}` : ""}</p><p className="font-semibold text-navy-shell">{i.title}</p><p className="text-slate-800">{i.body}</p></li>)}
        {h.ok && h.data.items.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">Heritage stories will appear here soon.</li>}
      </ul>
      <h2 className="mt-8 font-heading text-2xl font-bold text-navy-shell">{HERITAGE.voices}</h2>
      <ul role="list" className="mt-3 space-y-3">
        {v.ok && v.data.items.map((i) => <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-slate-800">&ldquo;{i.message}&rdquo;</p><p className="mt-1 text-sm text-slate-700">Member in {i.sector}</p></li>)}
        {v.ok && v.data.items.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No stories yet. Share yours below.</li>}
      </ul>
      <div id="share" className="mt-6 scroll-mt-24"><VoiceForm apiBase={publicApiBase()} /></div>
    </main>
  );
}
