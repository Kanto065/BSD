"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { HEADER_ACTIONS, MEGA_MENU } from "@/lib/hub";
import { SHELL, tl } from "@/lib/hub-shell-i18n";
import { t } from "@/lib/i18n";
import { isHiddenHref } from "@/lib/sections";
import { SITES } from "@/lib/site";
import { useLang } from "@/components/hub/LangProvider";

// Sticky header with the homepage specification's menu (Home, Services, Community, About, Support) and the right action hub.
// Each dropdown is a disclosure button (works with tap, Enter and Space), Escape closes it and returns focus, and a tap
// outside closes it. Inside a dropdown each hub links to its page and has its own disclosure for the third level of deep
// links. Below lg the whole menu folds behind one button. Links to modules hidden in /admin/site are left out.

const ring = "focus-visible:outline-white";
const item = `inline-flex min-h-12 w-full items-center gap-1 rounded-md px-3 text-sm font-medium text-white hover:bg-white/10 lg:w-auto ${ring}`;
const subLink = `flex min-h-12 flex-1 items-center gap-2 rounded-md px-3 text-sm text-slate-100 hover:bg-white/10 lg:text-slate-800 lg:hover:bg-slate-100 dark:lg:text-slate-100 dark:lg:hover:bg-slate-700 ${ring} lg:focus-visible:outline-top-bar`;

function Anchor({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href} className={className}>{children}</Link>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

/** `origin` is set on the Marketplace, where the hub's own pages need their full address. */
export default function MegaMenu({ hidden = [], origin = "" }: { hidden?: string[]; origin?: string }) {
  const to = (href: string) => (origin && href.startsWith("/") ? origin + href : href);
  const lang = useLang();
  const s = t(SHELL, lang);
  const [open, setOpen] = useState<number | null>(null);
  const [openHub, setOpenHub] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const root = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const shown = <T extends { href: string }>(list: T[]) => list.filter((l) => !isHiddenHref(l.href, hidden));

  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen((i) => {
        if (i !== null) buttons.current[i]?.focus();
        return null;
      });
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-navy-shell text-white shadow-sm print:hidden dark:border-b dark:border-slate-800 dark:bg-slate-950">
      <nav ref={root} aria-label="BayConnect" className="mx-auto max-w-7xl px-2 sm:px-4 lg:flex lg:items-center lg:gap-1">
        <div className="flex items-center justify-between">
          {/* No BayConnect logo file exists in the repo yet, so the brand tile stays. CLIENT-REVIEW: swap in the client's logo. */}
          <Anchor href={to("/")} className={`inline-flex min-h-12 items-center gap-2 px-2 ${ring}`}>
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-top-bar font-heading text-sm font-bold">B</span>
            <span className="flex flex-col leading-tight">
              <span className="font-heading text-base font-bold">{SITES.hub.name}</span>
              <span className="hidden text-[11px] text-slate-300 min-[360px]:block">{s.slogan}</span>
            </span>
          </Anchor>
          <button
            type="button"
            className={`inline-flex h-12 w-12 items-center justify-center rounded-md hover:bg-white/10 lg:hidden ${ring}`}
            aria-expanded={mobile}
            aria-controls="hub-menu"
            aria-label={mobile ? s.closeMenu : s.openMenu}
            onClick={() => setMobile((m) => !m)}
          >
            {mobile ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
        <ul id="hub-menu" role="list" className={`${mobile ? "block" : "hidden"} pb-3 lg:flex lg:flex-1 lg:flex-wrap lg:items-center lg:gap-0 lg:pb-0`}>
          {MEGA_MENU.map((m, i) =>
            m.sub.length === 0 ? (
              <li key={m.label}>
                <Anchor href={to(m.href)} className={item}>{tl(m.label, lang)}</Anchor>
              </li>
            ) : (
              <li key={m.label} className="relative">
                <button
                  type="button"
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  className={`${item} justify-between text-left lg:justify-start`}
                  aria-expanded={open === i}
                  aria-controls={`hub-sub-${i}`}
                  onClick={() => setOpen(open === i ? null : i)}
                >
                  {tl(m.label, lang)}
                  <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 motion-safe:transition-transform ${open === i ? "rotate-180" : ""}`} />
                </button>
                <ul
                  id={`hub-sub-${i}`}
                  role="list"
                  hidden={open !== i}
                  className="mt-1 rounded-lg bg-slate-800 p-1 motion-safe:animate-menu-in lg:absolute lg:left-0 lg:top-full lg:z-40 lg:max-h-[75vh] lg:w-72 lg:overflow-y-auto lg:bg-white lg:text-slate-900 lg:shadow-lg lg:ring-1 lg:ring-slate-200 dark:lg:bg-slate-800 dark:lg:text-slate-100 dark:lg:ring-slate-700"
                >
                  {shown(m.sub).map((sub) => {
                    const deep = sub.sub ? shown(sub.sub) : [];
                    const id = `hub-deep-${i}-${sub.label.replace(/[^a-z]/gi, "")}`;
                    return (
                      <li key={sub.label}>
                        <div className="flex items-center">
                          <Anchor href={to(sub.href)} className={subLink}>
                            {sub.icon && <span aria-hidden="true">{sub.icon}</span>}
                            {tl(sub.label, lang)}
                          </Anchor>
                          {deep.length > 0 && (
                            <button
                              type="button"
                              aria-expanded={openHub === id}
                              aria-controls={id}
                              aria-label={s.showLinks(tl(sub.label, lang))}
                              onClick={() => setOpenHub(openHub === id ? null : id)}
                              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-slate-100 hover:bg-white/10 lg:text-slate-700 lg:hover:bg-slate-100 dark:lg:text-slate-200 dark:lg:hover:bg-slate-700 ${ring} lg:focus-visible:outline-top-bar`}
                            >
                              <ChevronDown aria-hidden="true" className={`h-4 w-4 motion-safe:transition-transform ${openHub === id ? "rotate-180" : ""}`} />
                            </button>
                          )}
                        </div>
                        {deep.length > 0 && (
                          <ul id={id} role="list" hidden={openHub !== id} className="mb-1 ml-4 border-l border-white/20 pl-1 lg:border-slate-200 dark:lg:border-slate-600">
                            {deep.map((d) => (
                              <li key={d.label}>
                                <Anchor href={to(d.href)} className={subLink}>{tl(d.label, lang)}</Anchor>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ),
          )}
          <li className="lg:ml-auto lg:flex">
            <ul role="list" aria-label={s.yourBayConnect} className="lg:flex">
              {HEADER_ACTIONS.map((a) => (
                <li key={a.label}>
                  <Anchor href={to(a.href)} className={item}>{tl(a.label, lang)}</Anchor>
                </li>
              ))}
            </ul>
          </li>
        </ul>
      </nav>
    </header>
  );
}
