"use client";

import Link from "next/link";
import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { searchGuides, type GuideSummary } from "@/lib/portal-api";
import { CATEGORY_LABEL, PILLS, SEARCH } from "@/lib/portal";

// Search over the published guides. The API widens Banglish and Bangla words with the admin synonym table. The voice button
// uses the browser's own speech recognition (nothing is sent to a BayConnect model, there is none).

type Recognition = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void };
type RecognitionCtor = new () => Recognition;

export default function GuideSearch({ apiBase, zones }: { apiBase: string; zones: { slug: string; name: string }[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [zone, setZone] = useState("");
  const [items, setItems] = useState<GuideSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    setCanSpeak(!!(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      searchGuides(apiBase, { q, category, zone })
        .then((r) => live && (setItems(r.items), setFailed(false)))
        .catch(() => live && setFailed(true));
    }, q ? 300 : 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [apiBase, q, category, zone]);

  function speak() {
    if (listening) return rec.current?.stop();
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-GB"; // ponytail: English only, add a Bangla (bn-BD) switch once the client wants it
    r.interimResults = false;
    r.onresult = (e) => setQ(e.results[0]?.[0]?.transcript ?? "");
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="portal-q" className="sr-only">Search guides</label>
          <input
            id="portal-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={SEARCH.placeholder}
            className="min-h-12 w-full rounded-full border border-slate-300 bg-white px-5 pr-14 text-base text-slate-900 placeholder:text-slate-500 focus:border-top-bar focus:outline-none focus:ring-2 focus:ring-top-bar/30"
          />
          {canSpeak && (
            <button
              type="button"
              onClick={speak}
              aria-pressed={listening}
              aria-label={SEARCH.voice}
              className={`absolute right-0 top-0 flex h-12 w-12 items-center justify-center rounded-full ${listening ? "bg-red-600 text-white" : "text-slate-800"}`}
            >
              <Mic className="size-5" aria-hidden="true" />
             
            </button>
          )}
        </div>
        <div>
          <label htmlFor="portal-zone" className="sr-only">{SEARCH.zoneLabel}</label>
          <select id="portal-zone" value={zone} onChange={(e) => setZone(e.target.value)} className="min-h-12 w-full rounded-full border border-slate-300 bg-white px-4 text-base text-slate-900">
            <option value="">{SEARCH.allZones}</option>
            {zones.map((z) => (
              <option key={z.slug} value={z.slug}>{z.name}</option>
            ))}
          </select>
        </div>
      </form>

      <div role="group" aria-label="Filter guides" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {PILLS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={category === p.value}
            onClick={() => setCategory(p.value)}
            className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${category === p.value ? "border-top-bar bg-top-bar text-white" : "border-slate-300 bg-white text-slate-800"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-4">
        {failed && <p className="text-sm text-red-700">Guides could not be loaded. Please try again.</p>}
        {items && items.length === 0 && <p className="text-slate-700">{q || category || zone ? SEARCH.empty : SEARCH.noGuides}</p>}
        {items && items.length > 0 && (
          <ul role="list" className="grid gap-3 sm:grid-cols-2">
            {items.map((g) => (
              <li key={g.slug}>
                <Link href={`/portal/guides/${g.slug}`} className="card-lift flex min-h-12 flex-col rounded-xl border border-slate-200 bg-white p-4 hover:border-top-bar">
                  <span className="text-xs font-semibold text-top-bar">{[CATEGORY_LABEL[g.category] ?? g.category, zones.find((z) => z.slug === g.zoneSlug)?.name].filter(Boolean).join(", ")}</span>
                  <span className="mt-1 font-semibold text-navy-shell">{g.title}</span>
                  <span className="mt-1 text-sm text-slate-700">{g.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
