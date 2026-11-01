"use client";

import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { UTILITY, applyDataSaver, readDataSaver, writeDataSaver } from "@/lib/hub";
import SosModal from "@/components/hub/SosModal";

// Top utility bar, 36px tall. Each control keeps a 48px tap area through the ::before overlay. No live weather or alerts.
// Data saver adds the data-saver class to <html> (globals.css hides non-essential images) and is remembered in this browser.

const cell = "relative inline-flex h-9 items-center px-2 before:absolute before:inset-x-0 before:-inset-y-1.5 focus-visible:outline-white";

export default function UtilityBar() {
  const [saver, setSaver] = useState(false);
  const bell = useRef<HTMLDialogElement>(null);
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
          <button type="button" aria-label="Notifications" aria-haspopup="dialog" className={cell} onClick={() => bell.current?.showModal()}>
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>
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
      <dialog
        ref={bell}
        aria-labelledby="bell-title"
        onClick={(e) => e.target === bell.current && bell.current?.close()}
        className="sos-dialog m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 text-slate-900 sm:m-auto sm:max-w-md sm:rounded-2xl"
      >
        <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex items-center justify-between">
            <h2 id="bell-title" className="font-heading text-lg font-bold text-navy-shell">Notifications</h2>
            <button type="button" aria-label="Close" onClick={() => bell.current?.close()} className="flex h-12 w-12 items-center justify-center rounded-full text-2xl hover:bg-slate-100">&times;</button>
          </div>
          {/* Stub: no data yet. CLIENT-REVIEW: the empty message is ours. */}
          <ul role="list" className="mt-1">
            {UTILITY.notifications.map((g) => (
              <li key={g} className="border-b border-slate-200 py-2">
                <p className="text-sm font-semibold">{g}</p>
                <p className="text-sm text-slate-600">Nothing new.</p>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  );
}
