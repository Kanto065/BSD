"use client";

import { useEffect, useState } from "react";
import { memberCall } from "@/lib/member-api";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Globe, Handshake, Heart, Menu, Plus, Search, X, Zap } from "lucide-react";
import { MEGA_MENU } from "@/lib/hub";
import { isHiddenHref } from "@/lib/sections";
import { SITES } from "@/lib/site";
import Logo from "@/components/Logo";

// Top utility bar (Homepage Header doc, section 1).
const ALL_UTILITY = [
  { href: "/free-access", label: "Free Access Policy", icon: Globe },
  { href: "/community-initiative", label: "Community Initiative", icon: Handshake },
  { href: "/bayconnect", label: "Powered by BayConnect", icon: Zap },
];

// Header navigation (Directory document, section 1): Home | Services | Community | About | Support. Services and Community
// list the same hubs as the bayconnect.uk menu. About and Support hold this site's own pages.
type NavLink = { href: string; label: string };
const hubLinks = (menu: string): NavLink[] =>
  MEGA_MENU.find((m) => m.label === menu)!.sub.map((s) => ({ label: s.label, href: s.href === SITES.bsd.origin ? "/categories" : s.href.startsWith("/") ? SITES.hub.origin + s.href : s.href }));
const ALL_MENUS: { label: string; links: NavLink[] }[] = [
  { label: "Services", links: hubLinks("Services") },
  { label: "Community", links: hubLinks("Community") },
  { label: "About", links: [{ href: "/about", label: "About Us" }, { href: "/coverage-area", label: "Coverage Area" }, { href: "/community-initiative", label: "Community Initiative" }] },
  { label: "Support", links: [{ href: "/faq", label: "FAQ" }, { href: "/contact", label: "Contact" }] },
];

function NavA({ link, className, onClick, current }: { link: NavLink; className: string; onClick: () => void; current: boolean }) {
  return link.href.startsWith("/") ? (
    <Link href={link.href} onClick={onClick} aria-current={current ? "page" : undefined} className={className}>{link.label}</Link>
  ) : (
    <a href={link.href} className={className}>{link.label}</a>
  );
}

export default function Header({ hidden = [], apiBase }: { hidden?: string[]; apiBase?: string }) {
  const MENUS = ALL_MENUS.map((m) => ({ ...m, links: m.links.filter((l) => !hidden.includes(l.href) && !isHiddenHref(l.href.replace(SITES.hub.origin, ""), hidden)) })).filter((m) => m.links.length);
  const [menu, setMenu] = useState<string | null>(null);
  const closeAll = () => { setMenu(null); setOpen(false); };
  const UTILITY = ALL_UTILITY.filter((i) => !hidden.includes(i.href));
  const [open, setOpen] = useState(false);
  // The page is cached and the same for everyone, so "Sign in" is what the server sends. The browser then asks the API
  // whether a member session exists and swaps the label to "Account" if so.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!apiBase) return;
    const check = () =>
      memberCall(apiBase, "me")
        .then((r) => setSignedIn(!!r.user))
        .catch(() => setSignedIn(false));
    void check();
    // The account form announces sign in, sign out and account deletion.
    window.addEventListener("bsd:member-changed", check);
    return () => window.removeEventListener("bsd:member-changed", check);
  }, [apiBase]);
  const accountLabel = signedIn ? "Account" : "Sign in";
  const pathname = usePathname();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header className="bg-white">
      {/* On phones these links move into the menu (below), where they are easier to tap. */}
      <div className="on-dark hidden bg-brand-navy text-white sm:block">
        <nav
          aria-label="Utility"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-x-6 gap-y-1 px-6 py-2 text-xs font-medium"
        >
          {UTILITY.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="inline-flex items-center gap-1.5 py-0.5 hover:underline">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" onClick={() => setOpen(false)} aria-label="BSD home" className="inline-flex min-h-11 shrink-0 items-center">
            <Logo className="h-10 sm:h-12" priority />
          </Link>

          <nav
            aria-label="Main"
            className="hidden items-center gap-1 text-sm font-semibold text-brand-navy lg:flex"
            onKeyDown={(e) => { if (e.key === "Escape") setMenu(null); }}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null); }}
          >
            <NavA link={{ href: "/", label: "Home" }} onClick={closeAll} current={pathname === "/"} className="inline-flex min-h-12 items-center rounded-md px-3 hover:bg-slate-100" />
            {MENUS.map((m) => (
              <div key={m.label} className="relative">
                <button type="button" aria-expanded={menu === m.label} onClick={() => setMenu(menu === m.label ? null : m.label)} className="inline-flex min-h-12 items-center gap-1 rounded-md px-3 hover:bg-slate-100">
                  {m.label}
                  <ChevronDown className={`h-4 w-4 motion-safe:transition-transform ${menu === m.label ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {menu === m.label && (
                  <ul role="list" className="absolute left-0 top-full z-40 w-72 rounded-xl border border-slate-200 bg-white p-1 shadow-lg motion-safe:animate-menu-in">
                    {m.links.map((l) => (
                      <li key={l.label}><NavA link={l} onClick={closeAll} current={isActive(l.href)} className="flex min-h-12 items-center rounded-lg px-3 font-medium hover:bg-slate-100" /></li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/search" aria-label="Search" className="press hidden h-12 w-12 items-center justify-center rounded-md text-brand-navy hover:bg-slate-100 sm:flex">
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>
            <a href={`${SITES.hub.origin}/me?tab=saved`} aria-label="Saved Items" className="press hidden h-12 w-12 items-center justify-center rounded-md text-brand-navy hover:bg-slate-100 sm:flex">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </a>
            <Link href="/account" className="hidden min-h-11 items-center px-2 text-sm font-semibold text-brand-navy transition-colors hover:text-brand-blue active:text-brand-teal-dark sm:inline-flex">
              {accountLabel}
            </Link>
            <Link
              href="/submit"
              className="press inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand-blue px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-navy sm:px-4"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Submit Listing
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="press rounded-md p-2.5 text-brand-navy hover:bg-slate-100 active:bg-slate-200 lg:hidden"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {open && (
          <nav
            id="mobile-menu"
            aria-label="Mobile"
            className="flex flex-col gap-1 border-t border-slate-200 px-4 py-3 text-sm font-semibold text-brand-navy motion-safe:animate-menu-in lg:hidden"
          >
            <NavA link={{ href: "/", label: "Home" }} onClick={closeAll} current={pathname === "/"} className="rounded-md px-2 py-3 text-base hover:bg-slate-100" />
            {MENUS.map((m) => (
              <details key={m.label} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-md px-2 text-base hover:bg-slate-100">
                  {m.label}
                  <ChevronDown className="h-5 w-5 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" />
                </summary>
                {m.links.map((l) => (
                  <NavA key={l.label} link={l} onClick={closeAll} current={isActive(l.href)} className="flex min-h-12 items-center rounded-md pl-5 pr-2 text-base font-medium hover:bg-slate-100" />
                ))}
              </details>
            ))}
            <a href={`${SITES.hub.origin}/me?tab=saved`} className="rounded-md px-2 py-3 text-base hover:bg-slate-100 sm:hidden">Saved Items</a>
            <div className="mt-2 border-t border-slate-200 pt-2">
              <Link href="/account" onClick={() => setOpen(false)} className="block rounded-md px-2 py-3 text-base hover:bg-slate-100">
                {accountLabel}
              </Link>
              {UTILITY.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-md px-2 py-3 font-medium text-slate-600 hover:bg-slate-100"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
