import Link from "next/link";
import { Check, Plus } from "lucide-react";
import Reveal from "@/components/Reveal";
import HeroScene from "@/components/hub/HeroScene";
import type { ModuleKey } from "@/components/hub/modules";

// Small shared pieces for the Resources, Travel, Impact and policy pages. Colours: navy for hero bands, top-bar blue for
// links and buttons on white (AA), teal-800 for the care accent.

export const btnPrimary = "press inline-flex min-h-12 items-center justify-center rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell";
export const btnOutline = "press inline-flex min-h-12 items-center justify-center rounded-full border-2 border-top-bar px-6 text-base font-semibold text-top-bar hover:bg-slate-100";
export const btnLight = "press inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-base font-semibold text-navy-shell";
export const btnGhostDark = "press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold text-white ring-1 ring-white/50";
export const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04)] dark:border-slate-800 dark:bg-slate-900";
export const field = "mt-1 block min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 text-base text-slate-900";
export const label = "block text-sm font-semibold text-slate-800";
export const h2c = "font-heading text-2xl font-semibold tracking-tight text-navy-shell sm:text-3xl dark:text-white";

/** A link that is a Next route when local and a plain anchor when it leaves the hub. */
export function A({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  if (/^(https?:|tel:|mailto:|#)/.test(href)) {
    const out = /^https?:/.test(href);
    return <a href={href} className={className} {...(out ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>;
  }
  return <Link href={href} className={className}>{children}</Link>;
}

export function Hero({ pill, h1, sub, children, mod }: { pill: string; h1: string; sub?: string; children?: React.ReactNode; mod?: ModuleKey }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
      {mod && <HeroScene mod={mod} />}
      <div className="mx-auto max-w-5xl motion-safe:animate-rise">
        <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-teal-200">{pill}</p>
        <h1 className="mt-4 max-w-[26ch] font-heading text-3xl font-semibold tracking-tight sm:text-5xl">{h1}</h1>
        {sub && <p className="mt-4 max-w-[58ch] text-lg text-slate-300">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

export function Block({ id, title, sub, children, tint }: { id?: string; title: string; sub?: string; children: React.ReactNode; tint?: boolean }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} className={`scroll-mt-24 ${tint ? "bg-white" : ""}`}>
      <Reveal className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
        <h2 id={id ? `${id}-h` : undefined} className={h2c}>{title}</h2>
        {sub && <p className="mt-2 max-w-[60ch] text-slate-600 dark:text-slate-400">{sub}</p>}
        <div className="mt-6">{children}</div>
      </Reveal>
    </section>
  );
}

/** A narrow page for a sub route: back link, title, optional lead. */
export function SubPage({ back, backHref, title, lead, children, wide }: { back: string; backHref: string; title: string; lead?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
      <Link href={backHref} className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline underline-offset-2">{back}</Link>
      <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight text-navy-shell dark:text-white">{title}</h1>
      {lead && <p className="mt-2 text-lg text-slate-600 dark:text-slate-400">{lead}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}

export function Faq({ items }: { items: readonly { q: string; a: string }[] }) {
  return (
    <div className="space-y-2">
      {items.map((x) => (
        <details key={x.q} className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-medium text-navy-shell dark:text-white">{x.q}<Plus aria-hidden="true" className="size-5 shrink-0 text-slate-500 group-open:rotate-45 motion-safe:transition-transform" /></summary>
          <p className="px-4 pb-4 text-slate-600 dark:text-slate-400">{x.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Ribbon({ items }: { items: readonly string[] }) {
  return (
    <ul role="list" className="mt-4 flex flex-wrap gap-2 text-sm">
      {items.map((r) => <li key={r} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Check className="size-4 text-teal-300" aria-hidden="true" />{r}</li>)}
    </ul>
  );
}

/** Horizontal swipe row on a phone, grid from sm up. */
export function Swipe({ children }: { children: React.ReactNode }) {
  return <ul role="list" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">{children}</ul>;
}
