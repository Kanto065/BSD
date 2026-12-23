import Link from "next/link";
import { apiGet } from "@/lib/api";
import { SPONSOR, sponsorsLine, type Counters } from "@/lib/care";
import { SITES } from "@/lib/site";
import { CarePage, card, outlineBtn, primaryBtn } from "@/components/care/ui";
import { SponsorPacks } from "@/components/care/CareExtras";
import { publicApiBase } from "@/lib/api";
import type { PackView } from "@/lib/care-extras";

export const revalidate = 60;
export const metadata = { title: "Sponsor a Hadiya | BayConnect Care" };

// Pledge-only: no payment is taken on this site. Sponsors contact BayConnect and an admin confirms the gift outside the site.
export default async function Page() {
  const r = await apiGet<Counters>("/care/counters", { revalidate: 60 });
  const packsRes = await apiGet<{ items: PackView[] }>("/care/packs", { revalidate: 60 });
  const live = packsRes.ok ? packsRes.data.items : [];
  const c = r.ok && r.data.packsTarget > 0 ? r.data : null;
  return (
    <CarePage title="Sponsor a Hadiya & Share the Joy" lead="100% Transparent & Anonymized. For those who are able to help a neighbour.">
      <section className="rounded-2xl bg-teal-50 p-4 text-teal-950">
        <h2 className="font-heading text-lg font-bold">{SPONSOR.promiseTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">{SPONSOR.promise.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>

      {c && (
        <section className="mt-6" aria-label="Sponsorship progress">
          <p className="font-semibold text-navy-shell">{c.packsFunded} / {c.packsTarget} Festive Hadiya Packs Funded</p>
          {!!c.sponsors && <p className="text-sm text-slate-700">{sponsorsLine(c.sponsors)}</p>}
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={c.packsTarget} aria-valuenow={Math.min(c.packsFunded, c.packsTarget)}>
            <div className="h-full rounded-full bg-impact-teal" style={{ width: `${Math.min(100, (c.packsFunded / c.packsTarget) * 100)}%` }} />
          </div>
        </section>
      )}

      {live.length > 0 && <div className="mt-6"><SponsorPacks apiBase={publicApiBase()} packs={live} /></div>}

      {live.length === 0 && <ul role="list" className="mt-6 grid gap-3 sm:grid-cols-2">
        {SPONSOR.packs.map((p) => (
          <li key={p.title} className={card}>
            <h2 className="font-heading text-lg font-bold text-navy-shell">{p.title}</h2>
            <p className="mt-1 text-xl font-bold text-teal-800">{p.price} <span className="text-sm font-normal text-slate-700">/ Package</span></p>
            <p className="mt-1 text-sm text-slate-700">{p.line}</p>
          </li>
        ))}
      </ul>}

      <div className={`${card} mt-6`}>
        <h2 className="font-heading text-lg font-bold text-navy-shell">How to sponsor</h2>
        <p className="mt-1 text-slate-700">We do not take payment on this website. Contact us, tell us which pack you would like to sponsor, and we will explain how to give.</p>
        <a href={`${SITES.bsd.origin}/contact`} className={`${primaryBtn} mt-3`}>Contact us to sponsor</a>
      </div>

      <section className="mt-6">
        <h2 className="font-heading text-lg font-bold text-navy-shell">Non-Monetary In-Kind Giving &amp; Volunteering Options</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-800">
          <li>In-Kind Drop-off: {SPONSOR.dropOff}</li>
          <li>Volunteer Drive: {SPONSOR.volunteer}</li>
        </ul>
        <Link href="/volunteer" className={`${outlineBtn} mt-3`}>{SPONSOR.volunteer}</Link>
      </section>

      <p className="mt-6 rounded-xl bg-slate-100 p-3 text-sm font-semibold text-slate-800">{SPONSOR.zeroFee}</p>
    </CarePage>
  );
}
