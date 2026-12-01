import { CREDIT_STRIP, GOVERNANCE_HREF, LEGAL_NOTICES, NONPROFIT_LINE } from "@/lib/hub";
import { SHELL, tl } from "@/lib/hub-shell-i18n";
import { t, type Lang } from "@/lib/i18n";
import { SITES } from "@/lib/site";

// Short statutory notices, each linking to the Governance Hub, then the credit strip. The long text is on /legal.
// On bsd.wales, the Pass and the Marketplace (`external`) the links go to bayconnect.uk/governance. The language is
// passed in (not read from cookies here) so the static bsd.wales pages stay static.

export default function LegalBanner({ lang = "en", external = false }: { lang?: Lang; external?: boolean }) {
  const href = external ? SITES.hub.origin + GOVERNANCE_HREF : GOVERNANCE_HREF;
  return (
    <section aria-label={t(SHELL, lang).legalNotices} className="border-t border-slate-300 bg-slate-100 px-4 py-6 text-slate-800 print:bg-white dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
      <div className="mx-auto max-w-5xl">
        <ul role="list" className="grid gap-x-6 text-sm leading-relaxed md:grid-cols-2">
          {LEGAL_NOTICES.map((n) => (
            <li key={n.title}>
              <a href={href} className="inline-flex min-h-12 items-center py-1 hover:underline focus-visible:outline-top-bar">
                <span><span className="font-bold">{n.title}:</span> {tl(n.text, lang)}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-slate-300 pt-3 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300">
          <p>{tl(CREDIT_STRIP, lang)}</p>
          <p className="mt-1">{tl(NONPROFIT_LINE, lang)}</p>
        </div>
      </div>
    </section>
  );
}
