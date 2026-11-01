"use client";

import { useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { SOS } from "@/lib/hub";

// Emergency SOS: static content, tel: links, no data stored. A native modal dialog gives the focus trap and Escape.
// Bottom sheet on phones, centred card from sm up. The blurred backdrop is in globals.css (.sos-dialog).

export default function SosModal({ triggerClass }: { triggerClass: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dlg.current?.showModal()} className={`${triggerClass} font-bold underline underline-offset-2`}>
        SOS
      </button>
      <dialog
        ref={dlg}
        aria-labelledby="sos-title"
        onClick={(e) => e.target === dlg.current && dlg.current?.close()}
        className="sos-dialog m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-0 text-slate-900 sm:m-auto sm:max-w-xl sm:rounded-2xl"
      >
        <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <div className="flex items-start justify-between gap-2">
            <h2 id="sos-title" className="font-heading text-lg font-bold text-red-800">{SOS.title}</h2>
            <button type="button" aria-label="Close" onClick={() => dlg.current?.close()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-slate-100">
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <p className="text-sm text-slate-700">{SOS.tagline}</p>
          <p className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{SOS.dignity}</p>
          <ul role="list" className="mt-3 grid gap-2 sm:grid-cols-2">
            {SOS.hotlines.map((h) => (
              <li key={h.tel} className="rounded-xl border border-slate-200 p-3">
                <p className="text-sm font-bold">{h.title}</p>
                <p className="mt-1 text-xs text-slate-700">{h.sub}</p>
                <a href={h.tel} className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800">{h.cta}</a>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 text-sm font-bold text-navy-shell">{SOS.hubsHeading}</h3>
          <ul role="list" className="mt-1 space-y-2 text-sm">
            {SOS.hubs.map((h) => (
              <li key={h.name}>
                <p className="font-semibold">{h.name}</p>
                <p className="text-slate-700">{h.where}. {h.services}</p>
              </li>
            ))}
          </ul>
          <a href={SOS.mapHref} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-12 items-center font-semibold text-top-bar underline">{SOS.mapLabel}</a>
          <Link href="/care" onClick={() => dlg.current?.close()} className="mt-1 flex min-h-12 items-center font-semibold text-top-bar underline">Visit the Community Care &amp; Support Hub</Link>
        </div>
      </dialog>
    </>
  );
}
