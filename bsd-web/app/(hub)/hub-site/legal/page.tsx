import ComingSoon from "@/components/hub/ComingSoon";
import { LEGAL_BLOCKS, LEGAL_COPYRIGHT, LEGAL_HEADING } from "@/lib/hub";

export default function Page() {
  return (
    <ComingSoon path="/legal">
      {/* CLIENT-REVIEW: the client's long statutory text, verbatim (including "non-commercial,fuel"). The banner on every page carries the short notices. */}
      <section aria-labelledby="statutory" className="mt-10 max-w-[70ch] rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="statutory" className="font-heading text-lg font-bold text-navy-shell">{LEGAL_HEADING}</h2>
        <dl className="mt-3 space-y-4 text-sm leading-relaxed text-slate-800">
          {LEGAL_BLOCKS.map((b) => (
            <div key={b.title}>
              <dt className="font-bold">{b.title}:</dt>
              <dd>{b.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-700">{LEGAL_COPYRIGHT}</p>
      </section>
    </ComingSoon>
  );
}
