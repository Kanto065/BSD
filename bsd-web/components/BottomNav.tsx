"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Car, ClipboardCheck, Home, MessagesSquare, Plus, Search, Store, Ticket, User } from "lucide-react";
import { activeKey, inTravel, navHref, navKeys, showBottomNav, type NavKey } from "@/lib/bottom-nav";
import type { SiteKey } from "@/lib/site";
import { SHELL } from "@/lib/hub-shell-i18n";
import { t } from "@/lib/i18n";
import { useLang } from "@/components/hub/LangProvider";

const ICONS = { home: Home, search: Search, pass: Ticket, market: Store, profile: User, add: Plus, checklist: ClipboardCheck, community: MessagesSquare, jobs: Briefcase } satisfies Record<NavKey, typeof Home>;

const SAFE_HEIGHT = "h-[calc(4rem+env(safe-area-inset-bottom))]";

export default function BottomNav({ site }: { site: SiteKey }) {
  const pathname = usePathname();
  // Bangla labels only on the hub; the other sites have no language provider and stay in English.
  const s = t(SHELL, useLang());
  const labels = s.nav;
  if (!showBottomNav(pathname)) return null;
  const active = activeKey(site, pathname);

  return (
    <>
      <div aria-hidden="true" className={`${SAFE_HEIGHT} lg:hidden print:hidden`} />
      <nav
        aria-label={labels.sections}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-950 lg:hidden print:hidden ${SAFE_HEIGHT}`}
      >
        <ul className="flex h-16 px-4">
          {navKeys(site, pathname).map((key) => {
            if (key === "add") {
              return (
                <li key={key} className="flex flex-1 items-center justify-center">
                  {/* Opens the sheet that HubFab renders on every hub page. */}
                  <button type="button" aria-label={s.addSomething} aria-haspopup="dialog" onClick={() => { const d = document.getElementById("fab-sheet"); if (d instanceof HTMLDialogElement) d.showModal(); }} className="press flex h-12 w-12 touch-manipulation items-center justify-center rounded-full bg-top-bar text-white">
                    <Plus aria-hidden="true" className="h-7 w-7" />
                  </button>
                </li>
              );
            }
            const Icon = ICONS[key];
            const label = labels[key];
            const href = navHref(site, key);
            const isActive = key === active;
            const cls = `relative flex h-full min-h-11 w-full touch-manipulation select-none flex-col items-center justify-center gap-1 text-xs hover:text-bc-bar focus-visible:outline-offset-[-3px] motion-safe:transition-colors active:bg-slate-100 dark:active:bg-slate-800 ${
              isActive ? "font-semibold text-bc-bar dark:text-sky-300" : "text-slate-600 dark:text-slate-300"
            }`;
            const inner = (
              <>
                {isActive && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-bc-bar" />}
                <Icon aria-hidden="true" className="h-6 w-6" />
                <span>{label}</span>
              </>
            );
            return (
              <li key={key} className="relative flex flex-1">
                {key === "pass" && site === "hub" && inTravel(pathname) && (
                  <Link href="/travel" className="press absolute bottom-full left-1/2 mb-2 inline-flex min-h-11 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-navy-shell px-4 text-xs font-semibold text-white shadow-md"><Car className="h-4 w-4" aria-hidden="true" />Travel Guide</Link>
                )}
                {href.startsWith("/") ? (
                  <Link href={href} aria-current={isActive ? "page" : undefined} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <a href={href} aria-current={isActive ? "page" : undefined} className={cls}>
                    {inner}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
