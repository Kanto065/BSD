"use client";

import { useRef } from "react";
import { SITES } from "@/lib/site";
import { X } from "lucide-react";
import { useLang } from "@/components/hub/LangProvider";
import { t } from "@/lib/i18n";
import { SOS } from "@/lib/hub";
import { SOS_TEXT, type SosText } from "@/lib/sos-i18n";

// Emergency SOS: static content, tel: links, no data stored, no sign in. A native modal dialog gives the focus trap
// and Escape. Bottom sheet on phones, centred card from sm up. The blurred backdrop is in globals.css (.sos-dialog).
// The three big options are native <details>, so they open without JavaScript too: the /offline page renders the same
// SosContent from the service worker cache (public/hub-sw.js).

const call = "mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800";
const option = "group rounded-xl border-2 border-red-200 bg-white open:border-red-700";
const summary = "flex min-h-16 cursor-pointer list-none items-center justify-between gap-2 px-4 text-base font-bold text-slate-900 [&::-webkit-details-marker]:hidden";
// Absolute: the SOS button is also on bsd.wales, card and marketplace, where /care would not exist.
const hub = (path: string) => SITES.hub.origin + path;
const more = "flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2";

function Hotlines({ list }: { list: SosText["nhs"]["hotlines"] }) {
  return (
    <ul role="list" className="grid gap-2 sm:grid-cols-2">
      {list.map((h) => (
        <li key={h.tel} className="rounded-xl border border-slate-200 p-3">
          <p className="text-sm font-bold">{h.title}</p>
          <p className="mt-1 text-xs text-slate-700">{h.sub}</p>
          <a href={h.tel} className={call}>{h.cta}</a>
        </li>
      ))}
    </ul>
  );
}

function Option({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className={option}>
      <summary className={summary}>
        <span>{label}</span>
        <span aria-hidden="true" className="text-red-700 group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-red-100 px-3 pb-3 pt-2">{children}</div>
    </details>
  );
}

/** The SOS body: three big options with the hotlines inside. Used by the modal and the /offline page. */
export function SosContent({ text, onNavigate }: { text: SosText; onNavigate?: () => void }) {
  return (
    <>
      <p className="text-sm text-slate-700">{text.tagline}</p>
      <p className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{text.dignity}</p>
      <div className="mt-3 space-y-2">
        <Option label={text.nhs.label}>
          <Hotlines list={text.nhs.hotlines} />
        </Option>
        <Option label={text.food.label}>
          <h3 className="text-sm font-bold text-navy-shell">{text.food.heading}</h3>
          <ul role="list" className="mt-1 space-y-2 text-sm">
            {text.food.hubs.map((h) => (
              <li key={h.name}>
                <p className="font-semibold">{h.name}</p>
                <p className="text-slate-700">{h.where}. {h.services}</p>
              </li>
            ))}
          </ul>
          <a href={SOS.mapHref} target="_blank" rel="noopener noreferrer" className={`${more} mt-2`}>{text.food.mapLabel}</a>
          <a href={hub("/care/warm-hubs")} onClick={onNavigate} className={more}>{text.food.hubsLink}</a>
        </Option>
        <Option label={text.help.label}>
          <Hotlines list={text.help.hotlines} />
          <a href={hub("/care/request")} onClick={onNavigate} className={`${more} mt-2`}>{text.help.requestLink}</a>
        </Option>
      </div>
      <a href={hub("/care")} onClick={onNavigate} className={`${more} mt-2`}>{text.careLink}</a>
    </>
  );
}

/** `label` turns the trigger into a plain button with the caller's own style, for the "Emergency SOS" chip on a page. */
export default function SosModal({ triggerClass, label }: { triggerClass: string; label?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const text = t(SOS_TEXT, useLang());
  const close = () => dlg.current?.close();
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dlg.current?.showModal()} className={triggerClass}>
        {label ?? <span className="rounded-full bg-red-700 px-2.5 py-1 font-bold leading-none text-white"><span className="hidden sm:inline">Emergency </span>SOS</span>}
      </button>
      <dialog
        ref={dlg}
        aria-labelledby="sos-title"
        onClick={(e) => e.target === dlg.current && close()}
        className="sos-dialog m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-0 text-slate-900 sm:m-auto sm:max-w-xl sm:rounded-2xl"
      >
        <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <div className="flex items-start justify-between gap-2">
            <h2 id="sos-title" className="font-heading text-lg font-bold text-red-800">{text.title}</h2>
            <button type="button" aria-label={text.close} onClick={close} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-slate-100">
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <SosContent text={text} onNavigate={close} />
        </div>
      </dialog>
    </>
  );
}
