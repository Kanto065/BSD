"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import DataSaverToggle from "@/components/hub/DataSaverToggle";
import SpeechButton from "@/components/voice/SpeechButton";
import { VOICE } from "@/lib/voice-api";

// Section 3. A plain GET form to the feed, so search works without scripts. The mic fills the box from the browser's speech to text.

export default function VoiceSearch({ initial = "", category = "" }: { initial?: string; category?: string }) {
  const [q, setQ] = useState(initial);
  return (
    <form action="/community-voice" method="get" role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {category && <input type="hidden" name="category" value={category} />}
      <label className="relative block flex-1">
        <span className="sr-only">Search the community</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        <input
          name="q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={VOICE.searchPlaceholder}
          maxLength={100}
          className="min-h-12 w-full rounded-full border border-slate-300 bg-white pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-500 focus-visible:outline-top-bar"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className="press min-h-12 rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell">Search</button>
        <DataSaverToggle />
        <SpeechButton label="Voice search" onText={(t) => setQ(t.slice(0, 100))} />
      </div>
    </form>
  );
}
