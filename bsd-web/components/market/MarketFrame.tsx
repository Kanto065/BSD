import Link from "next/link";
import { SUB_BRAND } from "@/lib/market-home";

// The Marketplace's own bar and page width. The BayConnect header above it and the shared footer below come from the layout.

const link = "inline-flex min-h-12 shrink-0 items-center rounded-md px-2 text-sm font-medium text-slate-700 hover:text-bc-bar";
const HELP = [
  { href: "/safe-trading", label: "Safe Trading Rules" },
  { href: "/terms", label: "Terms & Disclaimer" },
  { href: "/help", label: "Help Center" },
  { href: "/contact", label: "Contact Support" },
];

export function MarketFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-bc-canvas">
      <div className="border-b border-slate-200 bg-white">
        <nav aria-label="Marketplace" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-1">
          <Link href="/" className="inline-flex min-h-12 items-center font-heading text-base font-bold text-bc-shell">{SUB_BRAND}</Link>
          <div className="-mx-2 flex items-center overflow-x-auto">
            <Link href="/search" className={link}>Browse</Link>
            <Link href="/buyer-requests" className={link}>Wanted</Link>
            <Link href="/my-account" className={link}>My Account</Link>
            <Link href="/post-listing" className="press ml-2 mr-2 hidden min-h-12 items-center rounded-full bg-bc-bar px-5 text-sm font-semibold text-white hover:bg-bc-shell sm:inline-flex">Post Listing</Link>
          </div>
        </nav>
      </div>
      <div className="flex-1">{children}</div>
      <nav aria-label="Marketplace help" className="border-t border-slate-200 bg-white">
        <ul role="list" className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 px-4 py-2 sm:flex">
          {HELP.map((h) => <li key={h.href}><Link href={h.href} className={`${link} -mx-2`}>{h.label}</Link></li>)}
        </ul>
      </nav>
    </div>
  );
}

/** Page width and the h1 for the inner pages. */
export function MarketMain({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="motion-safe:animate-rise">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-bc-shell">{title}</h1>
        {intro && <p className="mt-2 max-w-[60ch] text-slate-600">{intro}</p>}
      </div>
      <div className="mt-6">{children}</div>
    </main>
  );
}
