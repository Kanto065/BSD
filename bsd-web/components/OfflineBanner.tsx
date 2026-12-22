"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** One line at the top while there is no signal, with a short vibration when it goes. `sw` registers the page cache. */
export default function OfflineBanner({ text, sw }: { text: string; sw?: string }) {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (sw && "serviceWorker" in navigator) navigator.serviceWorker.register(sw).catch(() => undefined);
    setOff(!navigator.onLine);
    const down = () => { setOff(true); try { navigator.vibrate?.(60); } catch { /* not every phone allows it */ } };
    const up = () => setOff(false);
    window.addEventListener("offline", down);
    window.addEventListener("online", up);
    return () => { window.removeEventListener("offline", down); window.removeEventListener("online", up); };
  }, [sw]);
  if (!off) return null;
  return (
    <p role="status" className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-300 px-4 py-2 text-center text-sm font-semibold text-slate-950">
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />{text}
    </p>
  );
}
