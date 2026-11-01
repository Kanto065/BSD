import Link from "next/link";
import { ArrowRight, Briefcase, Home as HomeIcon, ShieldCheck } from "lucide-react";
import { BUYER_DEMAND } from "@/lib/market-api";
import { FAQ, FINAL_CTA, HUBS, TRUST, WHY } from "@/lib/market-home";
import { SITES } from "@/lib/site";

// The lower half of the Marketplace home page, in the order of the Master Document v1.1 (sections 7 to 12).
// All server rendered. The FAQ is native details elements, so it works from the keyboard with no script.

const primary = "press inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-base font-semibold text-bc-shell hover:bg-slate-100";
const ghost = "press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold text-white ring-1 ring-white/50 hover:bg-white/10";

export function BuyerDemand() {
  return (
    <section aria-labelledby="demand" className="rounded-2xl bg-bc-shell p-6 text-white sm:p-8">
      <p className="text-sm font-semibold text-slate-200">{BUYER_DEMAND.kicker}</p>
      <h2 id="demand" className="mt-1 font-heading text-2xl font-bold">{BUYER_DEMAND.title}</h2>
      <p className="mt-2 max-w-[55ch] text-slate-200">{BUYER_DEMAND.tagline}</p>
      <p className="mt-4 max-w-[55ch] font-medium">{BUYER_DEMAND.text}</p>
      <Link href="/buyer-requests" className={`${primary} mt-4`}>{BUYER_DEMAND.cta}</Link>
    </section>
  );
}

export function HubLinks() {
  const icons = [HomeIcon, Briefcase];
  return (
    <section aria-labelledby="hubs">
      <h2 id="hubs" className="font-heading text-xl font-bold text-bc-shell">{HUBS.title}</h2>
      <p className="mt-1 text-slate-600">{HUBS.tagline}</p>
      <ul role="list" className="mt-3 grid gap-3 md:grid-cols-2">
        {HUBS.items.map((h, i) => {
          const Icon = icons[i]!;
          return (
            <li key={h.href} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="flex items-center gap-2 font-heading text-lg font-bold text-bc-shell"><Icon className="h-5 w-5 text-bc-bar" aria-hidden="true" />{h.title}</h3>
              <p className="mt-2 flex-1 text-slate-700">{h.text}</p>
              <a href={h.href} className="press mt-4 inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-bc-bar px-6 text-base font-semibold text-white hover:bg-bc-shell">
                {h.cta}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function WhyChoose() {
  return (
    <section aria-labelledby="why">
      <h2 id="why" className="font-heading text-xl font-bold text-bc-shell">{WHY.title}</h2>
      <p className="mt-1 text-slate-600">{WHY.tagline}</p>
      <ul role="list" className="mt-3 grid gap-3 md:grid-cols-3">
        {WHY.pillars.map((p) => (
          <li key={p.title} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-heading text-base font-bold text-bc-shell">{p.title}</h3>
            <p className="mt-2 text-sm text-slate-700">{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MarketFaq() {
  return (
    <section aria-labelledby="faq">
      <h2 id="faq" className="font-heading text-xl font-bold text-bc-shell">{FAQ.title}</h2>
      <p className="mt-1 text-slate-600">{FAQ.tagline}</p>
      <div className="mt-3 space-y-3">
        {FAQ.items.map((f) => (
          <details key={f.question} className="rounded-xl bg-white ring-1 ring-slate-200">
            <summary className="flex min-h-12 cursor-pointer items-center px-4 py-2 font-semibold text-bc-shell">{f.question}</summary>
            <p className="px-4 pb-4 text-slate-700">{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function TrustRibbon() {
  return (
    <section aria-labelledby="trust" className="rounded-2xl bg-sky-50 p-5 ring-1 ring-sky-200">
      <h2 id="trust" className="flex items-center gap-2 font-heading text-lg font-bold text-sky-950"><ShieldCheck className="h-5 w-5" aria-hidden="true" />{TRUST.title}</h2>
      <ul role="list" className="mt-3 flex flex-wrap gap-2">
        {TRUST.pills.map((t) => (
          <li key={t} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-sky-950 ring-1 ring-sky-200"><span aria-hidden="true">✓ </span>{t}</li>
        ))}
      </ul>
    </section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="final" className="rounded-2xl bg-bc-shell p-6 text-center text-white sm:p-10">
      <h2 id="final" className="font-heading text-2xl font-bold sm:text-3xl">{FINAL_CTA.title}</h2>
      <p className="mx-auto mt-2 max-w-[55ch] text-slate-200">{FINAL_CTA.tagline}</p>
      <p className="mx-auto mt-2 max-w-[55ch] text-slate-200">{FINAL_CTA.subheading}</p>
      <div className="mt-5 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <Link href="/post-listing" className={primary}>{FINAL_CTA.post}</Link>
        <Link href="/search" className={ghost}>{FINAL_CTA.browse}</Link>
        <a href={SITES.card.origin} className={ghost}>{FINAL_CTA.pass}</a>
      </div>
    </section>
  );
}
