import { LEGAL_BLOCKS, LEGAL_COPYRIGHT, LEGAL_HEADING } from "@/lib/hub";

// The mandatory statutory banner. The layout puts it in the pre-footer of every hub page. Text lives in lib/hub.ts.

export default function LegalBanner() {
  return (
    <section aria-labelledby="legal-banner" className="border-t border-slate-300 bg-slate-100 px-4 py-8 text-slate-800 print:bg-white">
      <div className="mx-auto max-w-5xl">
        <h2 id="legal-banner" className="font-heading text-sm font-bold tracking-wide text-navy-shell">{LEGAL_HEADING}</h2>
        <dl className="mt-3 grid gap-4 text-sm leading-relaxed md:grid-cols-2">
          {LEGAL_BLOCKS.map((b) => (
            <div key={b.title}>
              <dt className="font-bold">{b.title}:</dt>
              <dd>{b.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 border-t border-slate-300 pt-3 text-xs text-slate-700">{LEGAL_COPYRIGHT}</p>
      </div>
    </section>
  );
}
