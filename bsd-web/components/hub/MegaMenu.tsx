"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { HEADER_ACTIONS, MEGA_MENU } from "@/lib/hub";
import { SITES } from "@/lib/site";

// Sticky header with the Revision 2 menu (Home, Services, Community, About, Support) and the right action hub. Each dropdown is a disclosure button (works with tap, Enter and Space), Escape
// closes it and returns focus, and a tap outside closes it. Below lg the whole menu folds behind one button.

const ring = "focus-visible:outline-white";
const item = `inline-flex min-h-12 w-full items-center gap-1 rounded-md px-3 text-sm font-medium text-white hover:bg-white/10 lg:w-auto ${ring}`;

function Anchor({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href} className={className}>{children}</Link>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

export default function MegaMenu() {
  const [open, setOpen] = useState<number | null>(null);
  const [mobile, setMobile] = useState(false);
  const root = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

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
    <header className="sticky top-0 z-30 bg-navy-shell text-white shadow-sm print:hidden">
      <nav ref={root} aria-label="BayConnect" className="mx-auto max-w-7xl px-2 sm:px-4 lg:flex lg:items-center lg:gap-1">
        <div className="flex items-center justify-between">
          <Link href="/" className={`inline-flex min-h-12 items-center gap-2 px-2 font-heading text-base font-bold ${ring}`}>
            <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-top-bar text-sm">B</span>
            {SITES.hub.name}
          </Link>
          <button
            type="button"
            className={`inline-flex h-12 w-12 items-center justify-center rounded-md hover:bg-white/10 lg:hidden ${ring}`}
            aria-expanded={mobile}
            aria-controls="hub-menu"
            aria-label={mobile ? "Close menu" : "Open menu"}
            onClick={() => setMobile((m) => !m)}
          >
            {mobile ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
        <ul id="hub-menu" role="list" className={`${mobile ? "block" : "hidden"} pb-3 lg:flex lg:flex-1 lg:flex-wrap lg:items-center lg:gap-0 lg:pb-0`}>
          {MEGA_MENU.map((m, i) =>
            m.sub.length === 0 ? (
              <li key={m.label}>
                <Anchor href={m.href} className={item}>{m.label}</Anchor>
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
                  {m.label}
                  <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 motion-safe:transition-transform ${open === i ? "rotate-180" : ""}`} />
                </button>
                <ul
                  id={`hub-sub-${i}`}
                  role="list"
                  hidden={open !== i}
                  className="mt-1 rounded-lg bg-slate-800 p-1 motion-safe:animate-menu-in lg:absolute lg:left-0 lg:top-full lg:z-40 lg:w-60 lg:bg-white lg:text-slate-900 lg:shadow-lg lg:ring-1 lg:ring-slate-200"
                >
                  {m.sub.map((s) => (
                    <li key={s.label}>
                      <Anchor href={s.href} className={`flex min-h-12 items-center rounded-md px-3 text-sm text-slate-100 hover:bg-white/10 lg:text-slate-800 lg:hover:bg-slate-100 ${ring} lg:focus-visible:outline-top-bar`}>
                        {s.label}
                      </Anchor>
                    </li>
                  ))}
                </ul>
              </li>
            ),
          )}
          <li className="lg:ml-auto lg:flex">
            <ul role="list" aria-label="Your BayConnect" className="lg:flex">
              {HEADER_ACTIONS.map((a) => (
                <li key={a.label}>
                  <Anchor href={a.href} className={item}>{a.label}</Anchor>
                </li>
              ))}
            </ul>
          </li>
        </ul>
      </nav>
    </header>
  );
}
