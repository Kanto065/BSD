"use client";

import { useEffect, useState } from "react";
import { UTILITY, applyDataSaver, readDataSaver, writeDataSaver } from "@/lib/hub";
import SosModal from "@/components/hub/SosModal";
import NotificationBell from "@/components/hub/NotificationBell";

// Top utility bar, 36px tall. Each control keeps a 48px tap area through the ::before overlay. No live weather or alerts.
// Data saver adds the data-saver class to <html> (globals.css hides non-essential images) and is remembered in this browser.

const cell = "relative inline-flex h-9 items-center px-2 before:absolute before:inset-x-0 before:-inset-y-1.5 focus-visible:outline-white";

export default function UtilityBar() {
  const [saver, setSaver] = useState(false);
  useEffect(() => {
    const on = readDataSaver();
    setSaver(on);
    applyDataSaver(on);
  }, []);

  return (
    <div className="h-9 bg-top-bar text-xs text-white print:hidden sm:text-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-x-2 px-2 sm:px-4">
        <p className="flex items-center gap-1">
          <span className="px-2 font-medium">{UTILITY.place}</span>
          <a href={UTILITY.warningsHref} target="_blank" rel="noopener noreferrer" className={`${cell} underline underline-offset-2`}>{UTILITY.warningsLabel}</a>
        </p>
        <div className="flex items-center">
          <SosModal triggerClass={cell} />
          <NotificationBell triggerClass={cell} />
          <button
            type="button"
            role="switch"
            aria-checked={saver}
            className={`${cell} gap-1`}
            onClick={() => {
              writeDataSaver(!saver);
              applyDataSaver(!saver);
              setSaver(!saver);
            }}
          >
            Data Saver: <span className="font-bold">{saver ? "ON" : "OFF"}</span>
          </button>
          {/* Only English exists for now. CLIENT-REVIEW: Bangla and Welsh need the client's translations. */}
          <p className="hidden items-center gap-1 px-2 sm:flex" aria-label="Language">
            {UTILITY.languages.map((l, i) => (
              <span key={l} aria-current={i === 0 ? "true" : undefined} className={i === 0 ? "font-bold" : "opacity-70"} title={i === 0 ? undefined : "Coming soon"}>
                {i > 0 && <span aria-hidden="true" className="mr-1 opacity-70">|</span>}
                {l}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}
