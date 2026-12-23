"use client";

import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";

// Browser speech to text (Web Speech API). Nothing is recorded or sent to BayConnect: the browser turns the voice into
// text and the text lands in the box. Hidden when the browser has no speech support.

type Rec = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void };
type Ctor = new () => Rec;

const LANGS = [
  { code: "en-GB", label: "English" },
  { code: "bn-BD", label: "বাংলা" },
];

export default function SpeechButton({ onText, label = "Speak" }: { onText: (text: string) => void; label?: string }) {
  const [lang, setLang] = useState("en-GB");
  const [listening, setListening] = useState(false);
  const rec = useRef<Rec | null>(null);
  // Looked up after mount: the server has no window, and a button that only the browser renders breaks hydration (React 418).
  const [Ctor, setCtor] = useState<Ctor | null>(null);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
    setCtor(() => w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null);
  }, []);
  if (!Ctor) return null;

  function toggle() {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new Ctor!();
    r.lang = lang;
    r.interimResults = false;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0]?.transcript ?? "").join(" ").trim());
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  return (
    <span className="inline-flex items-center gap-2">
      <select aria-label="Speech language" value={lang} onChange={(e) => setLang(e.target.value)} className="min-h-12 rounded-full border border-slate-300 bg-white px-3 text-sm">
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
      <button type="button" onClick={toggle} aria-pressed={listening} className="press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell hover:bg-slate-50">
        <Mic className="h-4 w-4" aria-hidden="true" />
        {listening ? "Listening... tap to stop" : label}
      </button>
    </span>
  );
}
