import Link from "next/link";
import { Calculator, Camera, FileSearch, FileSignature, LifeBuoy, Scale } from "lucide-react";

// The six tool widgets of section 2.9. Widget 2 is named "AI Contract Analyzer & EPC Estimator" in the document. The
// contract part is a fixed list of phrases with no AI, so the title does not claim it. CLIENT-REVIEW.

const btn = "press inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-navy-shell hover:border-top-bar";
const WIDGETS = [
  { Icon: FileSearch, title: "Contract Red Flags & EPC Estimator", line: "Scan lease agreements & check property energy costs.", links: [["Check My Agreement", "/housing/tools#c-h"], ["Estimate Energy Cost", "/housing/energy"]] },
  { Icon: Camera, title: "Digital Move-In Photo Inventory", line: "Timestamp room condition & gas/electric meters.", links: [["Open Move-In Vault", "/housing/vault"]] },
  { Icon: FileSignature, title: "Sublet Consent & Lead Swap Passbook", line: "Transfer student leases legally without penalty.", links: [["Generate Sublet Consent Form", "/housing/sublet-consent"]] },
  { Icon: Scale, title: "UK Housing Guarantor & Council Tax Guide", line: "Local guarantor options & Council Tax exemption.", links: [["Find Guarantor Scheme", "/housing/tools#g-h"], ["Tax Exemption", "/housing/tools#t-h"]] },
  { Icon: LifeBuoy, title: "Emergency Shelter & Dispute Mediation", line: "Night stay signposts, Shelter Cymru & Citizens Advice", links: [["Request Emergency Stay", "/housing/emergency"], ["Dispute Help", "/housing/help"]] },
] as const;
const box = "flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5";

function Head({ Icon, title, line }: { Icon: typeof Scale; title: string; line: string }) {
  return (
    <>
      <h3 className="flex items-start gap-2 font-semibold text-navy-shell"><Icon className="mt-0.5 size-5 shrink-0 text-top-bar" aria-hidden="true" />{title}</h3>
      <p className="mt-1 flex-1 text-sm text-slate-700">{line}</p>
    </>
  );
}

export default function SmartTools() {
  return (
    <ul role="list" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <li className={box}>
        <Head Icon={Calculator} title="Rent PW to PCM & Deposit Calculator" line="Calculate monthly rent and legal deposit caps." />
        <form action="/housing/tools" method="get" className="mt-4 flex gap-2">
          <label htmlFor="weekly" className="sr-only">Enter Weekly Rent (£)</label>
          <input id="weekly" name="weekly" inputMode="decimal" required placeholder="Enter Weekly Rent (£)" className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-400 bg-white px-3 text-base" />
          <button type="submit" className="press min-h-12 rounded-full bg-top-bar px-5 text-sm font-semibold text-white hover:bg-navy-shell">Calculate</button>
        </form>
      </li>
      {WIDGETS.map((w) => (
        <li key={w.title} className={box}>
          <Head Icon={w.Icon} title={w.title} line={w.line} />
          <div className="mt-4 flex flex-wrap gap-2">{w.links.map(([label, href]) => <Link key={href} href={href} className={btn}>{label}</Link>)}</div>
        </li>
      ))}
    </ul>
  );
}
