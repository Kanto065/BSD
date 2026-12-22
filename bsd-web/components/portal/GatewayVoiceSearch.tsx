
"use client";

import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { btnOutline } from "@/components/hub/ui";
import { SEARCH } from "@/lib/portal";

type Recognition = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionConstructor = new () => Recognition;

export default function GatewayVoiceSearch() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const constructor = useRef<RecognitionConstructor | undefined>(undefined);
  const active = useRef<Recognition | null>(null);

  useEffect(() => {
    const browser = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    constructor.current = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    setSupported(Boolean(constructor.current));
    return () => {
      const recognition = active.current;
      if (!recognition) return;
      recognition.onresult = recognition.onend = recognition.onerror = null;
      recognition.stop();
    };
  }, []);

  if (!supported) return null;

  return (
    <button type="button" className={`${btnOutline} !px-3`} aria-label={SEARCH.voice} aria-pressed={listening}
      onClick={(event) => {
        if (active.current) {
          active.current.stop();
          return;
        }
        if (!constructor.current) return;
        const input = event.currentTarget.form?.elements.namedItem("q");
        const recognition = new constructor.current();
        recognition.lang = "en-GB";
        recognition.onresult = (result) => {
          if (!(input instanceof HTMLInputElement)) return;
          input.value = result.results[0]?.[0]?.transcript ?? "";
          if (input.value) input.form?.requestSubmit();
        };
        recognition.onend = recognition.onerror = () => {
          active.current = null;
          setListening(false);
        };
        try {
          recognition.start();
          active.current = recognition;
          setListening(true);
        } catch {
          setListening(false);
        }
      }}>
      <Mic className="size-5" aria-hidden="true" />
    </button>
  );
}
