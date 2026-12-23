"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Plus, X } from "lucide-react";
import { showFloatingAdd } from "@/lib/bottom-nav";
import { FAB_WHATSAPP, fabActions, PORTAL_FAB_ACTIONS, PORTAL_FAB_WHATSAPP } from "@/lib/hub";
import { SHELL, tl } from "@/lib/hub-shell-i18n";
import { t } from "@/lib/i18n";
import { useLang } from "@/components/hub/LangProvider";

// The + button and its bottom sheet. A native modal dialog gives the focus trap, Escape to close and focus return.
// It is the only floating control: WhatsApp Support sits inside the sheet. Hidden from lg up where the menu carries the links.

const row = "flex min-h-12 items-center rounded-lg px-3 text-base font-semibold text-top-bar hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800";

/** `origin` is set on the other sites, where the hub's own pages need their full address. */
export default function HubFab({ origin = "" }: { origin?: string }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const lang = useLang();
  const pathname = usePathname() ?? "/";
  // On the hub the + sits in the bottom bar. The Portal has its own bar, so there it floats above the middle.
  const floating = showFloatingAdd(origin ? "bsd" : "hub", pathname);
  const portal = !origin && floating;
  const actions = portal ? PORTAL_FAB_ACTIONS : fabActions(origin ? "/" : pathname);
  const whatsapp = portal ? PORTAL_FAB_WHATSAPP : FAB_WHATSAPP;
  const s = t(SHELL, lang);
  return (
    <>
      {floating && <button
        type="button"
        aria-label={s.addSomething}
        aria-haspopup="dialog"
        onClick={() => sheet.current?.showModal()}
        className={`fixed z-40 ${portal ? "bottom-[calc(72px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2" : "bottom-[calc(80px+env(safe-area-inset-bottom))] right-5"} flex h-14 w-14 touch-manipulation items-center justify-center rounded-full bg-top-bar text-white shadow-lg motion-safe:transition-transform active:scale-95 print:hidden lg:hidden`}
      >
        <Plus className="h-7 w-7" aria-hidden="true" />
      </button>}
      <dialog
        id="fab-sheet"
        ref={sheet}
        aria-labelledby="fab-title"
        onClick={(e) => e.target === sheet.current && sheet.current?.close()}
        className="m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/50 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="mx-auto max-w-lg px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
          <div className="flex items-center justify-between">
            <h2 id="fab-title" className="font-heading text-lg font-bold text-navy-shell dark:text-white">{s.addTitle}</h2>
            <button type="button" aria-label={s.close} onClick={() => sheet.current?.close()} className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <ul role="list" className="mt-1">
            {actions.map((a) => (
              <li key={a.label}>
                {!origin && a.href.startsWith("/") ? (
                  <Link href={a.href} onClick={() => sheet.current?.close()} className={row}>{tl(a.label, lang)}</Link>
                ) : (
                  <a href={a.href.startsWith("/") ? origin + a.href : a.href} className={row}>{tl(a.label, lang)}</a>
                )}
              </li>
            ))}
            <li className="mt-1 border-t border-slate-200 pt-1 dark:border-slate-700">
              <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className={`${row} gap-2`}>
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {tl(whatsapp.label, lang)}
              </a>
            </li>
          </ul>
        </div>
      </dialog>
    </>
  );
}
