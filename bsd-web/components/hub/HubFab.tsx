"use client";

import { useRef } from "react";
import Link from "next/link";
import { MessageCircle, Plus, X } from "lucide-react";
import { FAB_ACTIONS, FAB_WHATSAPP } from "@/lib/hub";

// The + button and its bottom sheet. A native modal dialog gives the focus trap, Escape to close and focus return.
// It is the only floating control: WhatsApp Support sits inside the sheet. Hidden from lg up where the menu carries the links.

const row = "flex min-h-12 items-center rounded-lg px-3 text-base font-semibold text-top-bar hover:bg-slate-100";

export default function HubFab() {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label="Add something"
        aria-haspopup="dialog"
        onClick={() => sheet.current?.showModal()}
        className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-5 z-40 flex h-14 w-14 touch-manipulation items-center justify-center rounded-full bg-top-bar text-white shadow-lg motion-safe:transition-transform active:scale-95 print:hidden lg:hidden"
      >
        <Plus className="h-7 w-7" aria-hidden="true" />
      </button>
      <dialog
        id="fab-sheet"
        ref={sheet}
        aria-labelledby="fab-title"
        onClick={(e) => e.target === sheet.current && sheet.current?.close()}
        className="m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/50"
      >
        <div className="mx-auto max-w-lg px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
          <div className="flex items-center justify-between">
            <h2 id="fab-title" className="font-heading text-lg font-bold text-navy-shell">Add to BayConnect</h2>
            <button type="button" aria-label="Close" onClick={() => sheet.current?.close()} className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-slate-100">
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <ul role="list" className="mt-1">
            {FAB_ACTIONS.map((a) => (
              <li key={a.label}>
                {a.href.startsWith("/") ? (
                  <Link href={a.href} onClick={() => sheet.current?.close()} className={row}>{a.label}</Link>
                ) : (
                  <a href={a.href} className={row}>{a.label}</a>
                )}
              </li>
            ))}
            <li className="mt-1 border-t border-slate-200 pt-1">
              <a href={FAB_WHATSAPP.href} target="_blank" rel="noopener noreferrer" className={`${row} gap-2`}>
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {FAB_WHATSAPP.label}
              </a>
            </li>
          </ul>
        </div>
      </dialog>
    </>
  );
}
