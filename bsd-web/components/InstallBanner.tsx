"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import InstallButton from "@/components/hub/InstallButton";
import { SHELL } from "@/lib/hub-shell-i18n";

const KEY = "bsd-install-dismissed";

/**
 * Phones only: the Add to Home Screen banner. It also registers the page cache (public/sw.js), which is what makes
 * pages already opened readable offline. Gone once installed or dismissed.
 */
export default function InstallBanner({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    let hidden = window.matchMedia("(display-mode: standalone)").matches;
    try { hidden ||= localStorage.getItem(KEY) === "1"; } catch { /* storage can be blocked */ }
    setShow(!hidden);
  }, []);
  if (!show) return null;
  return (
    <aside aria-label="Install" className="on-dark mx-4 mt-6 flex items-start gap-3 rounded-2xl bg-brand-navy p-4 text-white sm:hidden">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{text}</p>
        <InstallButton label="Install" ios={SHELL.en.installIos} other={SHELL.en.installOther} />
      </div>
      <button type="button" aria-label="Dismiss" onClick={() => { setShow(false); try { localStorage.setItem(KEY, "1"); } catch { /* as above */ } }} className="-mr-2 -mt-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </aside>
  );
}
