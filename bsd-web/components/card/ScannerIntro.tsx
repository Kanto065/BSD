import Link from "next/link";
import { MERCHANT, SCANNER as S } from "@/lib/pass-doc";

/** What the scanner page says to someone who is not signed in as a merchant yet. The working till stays free of it. */
export default function ScannerIntro({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6 text-slate-200">
      <header>
        <h1 className="font-heading text-2xl font-bold text-white">{S.title}</h1>
        <p className="mt-1">{S.tagline}</p>
      </header>
      {children}
      <ol role="list" className="space-y-4">
        {S.steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-slate-900">{i + 1}</span>
            <div>
              <h2 className="font-semibold text-white">{s.title}</h2>
              <p className="text-sm">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <section>
        <h2 className="font-semibold text-white">{S.guarantee}</h2>
        <p className="mt-1 text-sm">{S.guaranteeText}</p>
      </section>
      <Link href="/merchants/stand" className="inline-flex min-h-12 items-center font-semibold text-teal-300 underline underline-offset-4 focus-visible:outline-white">{MERCHANT.stand}</Link>
    </div>
  );
}
