import type { Metadata } from "next";
import QRCode from "qrcode";
import PrintButton from "@/components/card/PrintButton";
import { PASS_HERO } from "@/lib/pass-site-labels";
import { SITES } from "@/lib/site";

export const metadata: Metadata = { title: "Counter QR stand | BSD Privilege Pass" };

// The A5 counter stand. The browser prints it or saves it as a PDF, so there is no PDF file to keep up to date. The QR
// opens the Pass site, where customers get their free pass or open the one they have.
export default async function Page() {
  const svg = await QRCode.toString(SITES.card.origin, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  return (
    <main className="flex-1 bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <style>{"@page { size: A5 portrait; margin: 0 } @media print { body > :not(main) { display: none !important } body { min-height: 0 !important } }"}</style>
      <div className="mx-auto max-w-md text-center print:hidden">
        <h1 className="font-heading text-2xl font-bold text-bc-shell">Counter QR stand</h1>
        <p className="mt-2 text-slate-700">Print this on A5 paper or save it as a PDF from the print window, then stand it by your till.</p>
        <PrintButton />
      </div>
      <article className="mx-auto mt-6 flex aspect-[148/210] w-full max-w-[148mm] flex-col items-center justify-between bg-white p-[8%] text-center shadow-lg print:mt-0 print:h-[209mm] print:w-[148mm] print:shadow-none">
        <div>
          <p className="font-heading text-lg font-bold text-teal-800">BayConnect Privilege Pass</p>
          <p className="mt-2 font-heading text-3xl font-bold leading-tight text-bc-shell">Privilege Pass accepted here</p>
        </div>
        <div role="img" aria-label="QR code for card.bsd.wales" className="w-3/5 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <p className="font-heading text-xl font-bold text-bc-shell">Scan to get your free pass</p>
          <p className="mt-1 text-slate-700">{PASS_HERO.sub}</p>
          <p className="mt-3 font-semibold text-teal-800">card.bsd.wales</p>
        </div>
      </article>
    </main>
  );
}
