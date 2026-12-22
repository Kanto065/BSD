import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgePoundSterling, BookOpen, Printer, ScanLine, Users } from "lucide-react";
import { CardFrame } from "@/components/card/CardFrame";
import { MERCHANT as M } from "@/lib/pass-doc";
import { SITE_NAV } from "@/lib/pass-site-labels";
import { SITES } from "@/lib/site";

export const metadata: Metadata = { title: `${SITE_NAV.merchants} | BSD Privilege Pass` };

const ICONS = [BadgePoundSterling, Users, BookOpen];
const tool = "press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-bc-shell hover:border-teal-700";

export default function Page() {
  return (
    <CardFrame banner={false}>
      <main>
        <section className="on-dark bg-teal-900 px-4 py-12 text-white sm:py-16">
          <div className="mx-auto max-w-4xl motion-safe:animate-rise">
            <p className="text-sm font-semibold text-teal-200">{M.pill}</p>
            <h1 className="mt-3 font-heading text-4xl font-bold tracking-tight">{M.title}</h1>
            <p className="mt-3 max-w-[56ch] text-lg text-teal-50">{M.sub}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href={`${SITES.bsd.origin}/submit`} className="press inline-flex min-h-12 items-center rounded-full bg-white px-6 text-base font-semibold text-teal-900">{M.register}</a>
              <a href={`${SITES.bsd.origin}/account`} className="press inline-flex min-h-12 items-center rounded-full px-5 text-base font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">{M.dashboard}</a>
            </div>
            <p className="mt-3 text-sm text-teal-100">{M.micro}</p>
          </div>
        </section>
        <div className="mx-auto max-w-4xl space-y-12 px-4 py-12">
          <section aria-labelledby="why-h">
            <h2 id="why-h" className="font-heading text-2xl font-bold text-bc-shell">{M.why}</h2>
            <ul role="list" className="mt-4 grid gap-6 sm:grid-cols-3">
              {M.values.map((v, i) => {
                const Icon = ICONS[i]!;
                return (
                  <li key={v.title}>
                    <Icon className="h-7 w-7 text-teal-700" aria-hidden="true" />
                    <h3 className="mt-2 font-heading font-semibold text-bc-shell">{v.title}</h3>
                    <p className="mt-1 text-slate-700">{v.text}</p>
                  </li>
                );
              })}
            </ul>
          </section>
          <section aria-labelledby="steps-h">
            <h2 id="steps-h" className="font-heading text-2xl font-bold text-bc-shell">{M.stepsTitle}</h2>
            <ol role="list" className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              {M.steps.map((s, i) => (
                <li key={s} className="flex items-center gap-3 font-semibold text-bc-shell">
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white">{i + 1}</span>
                  {s}
                  {i < 2 && <ArrowRight className="hidden h-5 w-5 text-slate-500 sm:block" aria-hidden="true" />}
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="tools-h">
            <h2 id="tools-h" className="font-heading text-2xl font-bold text-bc-shell">Quick merchant tools & downloads</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/merchants/stand" className={tool}><Printer className="h-4 w-4" aria-hidden="true" />{M.stand}</Link>
              <Link href="/verify" className={tool}><ScanLine className="h-4 w-4" aria-hidden="true" />{M.scanner}</Link>
            </div>
          </section>
        </div>
      </main>
    </CardFrame>
  );
}
