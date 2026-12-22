import type { Metadata } from "next";
import { CardFrame, CardMain } from "@/components/card/CardFrame";
import { REDEEM } from "@/lib/pass-doc";
import { SITE_NAV } from "@/lib/pass-site-labels";

export const metadata: Metadata = { title: `${SITE_NAV.howItWorks} | BSD Privilege Pass` };

export default function Page() {
  return (
    <CardFrame>
      <CardMain title={REDEEM.title} intro={REDEEM.tagline}>
        <div className="grid gap-4 md:grid-cols-2">
          {REDEEM.tracks.map((t) => (
            <section key={t.title} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <h2 className="font-heading text-xl font-bold text-bc-shell">{t.title}</h2>
              <ol role="list" className="mt-4 space-y-4">
                {t.steps.map((s, i) => (
                  <li key={s.title} className="flex gap-3">
                    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">{i + 1}</span>
                    <div>
                      <h3 className="font-semibold text-bc-shell">{s.title}</h3>
                      <p className="mt-0.5 text-slate-700">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
        <p className="mt-6 max-w-[65ch] text-slate-700">{REDEEM.closing}</p>
      </CardMain>
    </CardFrame>
  );
}
