"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

// PWA install badge. Chrome, Edge and Android fire beforeinstallprompt, which we keep and replay on tap. Safari has no
// prompt, so a tap shows how to add the app by hand (Share, then Add to Home Screen on iPhone and iPad).

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function InstallButton({ label, ios, other }: { label: string; ios: string; other: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [help, setHelp] = useState<string | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    const keep = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const done = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (installed) return null;
  return (
    <div className="mt-1">
      <button
        type="button"
        aria-expanded={evt ? undefined : help !== null}
        onClick={async () => {
          if (evt) {
            await evt.prompt();
            setEvt(null);
          } else setHelp(/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && "ontouchend" in document ? ios : other);
        }}
        className="press inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/30 px-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-white"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      {help && <p role="status" className="mt-2 max-w-[36ch] text-xs text-slate-300">{help}</p>}
    </div>
  );
}
