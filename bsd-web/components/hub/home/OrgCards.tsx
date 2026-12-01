"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { useLang } from "@/components/hub/LangProvider";
import { DROP_STATE, HOME, ORG_ROLE_BN, ORG_TAB_BN, orgInfo } from "@/lib/hub-home";
import { ORGS, ORG_TABS, mapsLink, type DropIn, type OrgTab } from "@/lib/resources";
import { SOS } from "@/lib/hub";

// Section 6 (and /resources): filter tabs and organisation cards. "View Services & Signposting" opens a native modal
// dialog (focus trap, Escape and focus return from the browser) with hours, address and the dignity guidelines.

export default function OrgCards({ drops }: { drops: DropIn[] }) {
  const lang = useLang();
  const [tab, setTab] = useState<OrgTab>("all");
  const [open, setOpen] = useState<(typeof ORGS)[number] | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const bn = lang === "bn";
  const info = open ? orgInfo(open.name, drops, SOS.hubs) : null;

  return (
    <>
      <div role="group" aria-label={bn ? "সংগঠন বাছাই করুন" : "Filter organisations"} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {ORG_TABS.map((x) => (
          <button key={x.key} type="button" aria-pressed={tab === x.key} onClick={() => setTab(x.key)} className={`press inline-flex min-h-12 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${tab === x.key ? "bg-top-bar text-white" : "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-100"}`}>
            {bn ? ORG_TAB_BN[x.key] : x.label}
          </button>
        ))}
      </div>
      <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ORGS.filter((o) => tab === "all" || o.tab.includes(tab as Exclude<OrgTab, "all">)).map((o) => (
          <li key={o.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <h3 className="font-heading text-lg font-bold text-navy-shell dark:text-white">{o.name}</h3>
            <p className="mt-1 text-slate-700 dark:text-slate-300">{bn ? ORG_ROLE_BN[o.role] ?? o.role : o.role}</p>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => { setOpen(o); dlg.current?.showModal(); }}
              className="press mt-3 inline-flex min-h-12 items-center rounded-full border-2 border-top-bar px-5 text-sm font-semibold text-top-bar hover:bg-slate-100 dark:border-sky-300 dark:text-sky-300 dark:hover:bg-slate-800"
            >
              ℹ️ {HOME.orgView[lang]}
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dlg}
        aria-labelledby="org-dlg-h"
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dlg.current && dlg.current?.close()}
        className="w-[min(32rem,calc(100%-2rem))] rounded-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/60 dark:bg-slate-900 dark:text-slate-100"
      >
        {open && info && (
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 id="org-dlg-h" className="font-heading text-xl font-bold text-navy-shell dark:text-white">{open.name}</h2>
              <button type="button" aria-label={HOME.close[lang]} onClick={() => dlg.current?.close()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{bn ? ORG_ROLE_BN[open.role] ?? open.role : open.role}</p>
            <dl className="mt-4 space-y-3">
              <div>
                <dt className="text-sm font-bold">{HOME.orgHours[lang]}</dt>
                <dd>
                  {info.hours ?? DROP_STATE.TBC[lang]}
                  {info.state && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold dark:bg-slate-800">{DROP_STATE[info.state][lang]}</span>}
                  <span className="block text-sm text-slate-700 dark:text-slate-300">{HOME.orgTbc[lang]}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-bold">{HOME.orgAddress[lang]}</dt>
                <dd>{info.address ?? "Swansea"}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold">{HOME.orgGuidelines[lang]}</dt>
                <dd className="text-slate-800 dark:text-slate-200">{HOME.orgRules[lang]}</dd>
              </div>
            </dl>
            <a href={info.map ?? mapsLink(`${open.name} Swansea`)} target="_blank" rel="noopener noreferrer" className="press mt-5 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">
              {HOME.directions[lang]}
            </a>
          </div>
        )}
      </dialog>
    </>
  );
}
