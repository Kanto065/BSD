import Link from "next/link";
import { CREDIT_STRIP, GOVERNANCE_HREF, LEGAL_NOTICES, NONPROFIT_LINE } from "@/lib/hub";

// Short statutory notices, each linking to the Governance Hub, then the credit strip. The long text is on /legal.

export default function LegalBanner() {
  return (
    <section aria-label="Legal notices" className="border-t border-slate-300 bg-slate-100 px-4 py-6 text-slate-800 print:bg-white">
      <div className="mx-auto max-w-5xl">
        <ul role="list" className="grid gap-x-6 text-sm leading-relaxed md:grid-cols-2">
          {LEGAL_NOTICES.map((n) => (
            <li key={n.title}>
              <Link href={GOVERNANCE_HREF} className="inline-flex min-h-12 items-center py-1 hover:underline focus-visible:outline-top-bar">
                <span><span className="font-bold">{n.title}:</span> {n.text}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-slate-300 pt-3 text-xs text-slate-700">
          <p>{CREDIT_STRIP}</p>
          <p className="mt-1">{NONPROFIT_LINE}</p>
        </div>
      </div>
    </section>
  );
}
