import { LEGAL_BLOCKS, LEGAL_COPYRIGHT, LEGAL_HEADING } from "@/lib/hub";
import { DRAFT_NOTE, type PolicyHub } from "@/lib/legal";
import { SubPage, card } from "@/components/hub/ui";

// One layout for the three policy hubs: contents list, sections with anchors, and the client's statutory text on /legal.

export default function PolicyPage({ hub, statutory }: { hub: PolicyHub; statutory?: boolean }) {
  return (
    <SubPage back="BayConnect home" backHref="/" title={hub.title} lead={hub.lead}>
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{DRAFT_NOTE}</p>
      <nav aria-label="Contents" className="mt-5">
        <ul role="list" className="flex flex-wrap gap-2">
          {[...hub.sections, ...(statutory ? [{ id: "statutory", title: "Statutory notices" }] : [])].map((s) => (
            <li key={s.id}><a href={`#${s.id}`} className="press inline-flex min-h-12 items-center rounded-full bg-slate-200 px-4 text-sm font-semibold text-slate-900">{s.title}</a></li>
          ))}
        </ul>
      </nav>
      <div className="mt-6 space-y-4">
        {hub.sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className={`${card} scroll-mt-24`}>
            <h2 id={`${s.id}-h`} className="font-heading text-xl font-bold text-navy-shell">{s.title}</h2>
            <div className="mt-2 max-w-[70ch] space-y-2 text-slate-800">{s.body.map((p) => <p key={p}>{p}</p>)}</div>
          </section>
        ))}
        {statutory && (
          // CLIENT-REVIEW: the client's long statutory text, verbatim (including "non-commercial,fuel").
          <section id="statutory" aria-labelledby="statutory-h" className={`${card} scroll-mt-24`}>
            <h2 id="statutory-h" className="font-heading text-xl font-bold text-navy-shell">{LEGAL_HEADING}</h2>
            <dl className="mt-3 space-y-4 text-slate-800">
              {LEGAL_BLOCKS.map((b) => (
                <div key={b.title}><dt className="font-bold">{b.title}:</dt><dd>{b.text}</dd></div>
              ))}
            </dl>
            <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-700">{LEGAL_COPYRIGHT}</p>
          </section>
        )}
      </div>
    </SubPage>
  );
}
