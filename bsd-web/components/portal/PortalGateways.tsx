import Link from "next/link";
import { BriefcaseBusiness, Bus, Check, House } from "lucide-react";
import PassMock from "@/components/PassMock";
import { ListingGrid } from "@/components/housing/ListingCard";
import { btnOutline, btnPrimary } from "@/components/hub/ui";
import { publicApiBase } from "@/lib/api";
import { housingList } from "@/lib/housing-api";
import { GATEWAYS, JOBS_TOOLS, PASS_PREVIEW, TRAVEL_COPY } from "@/lib/portal";

// Sections 2.8 to 2.10 of the Portal document: Housing with the newest homes, Jobs, and Travel beside the Privilege Pass.

const box = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const row = "mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap";
const [housing, jobs, travel] = GATEWAYS;

function Head({ g, Icon }: { g: (typeof GATEWAYS)[number]; Icon: typeof House }) {
  return (
    <>
      <h2 className="flex items-start gap-2 font-heading text-xl font-bold text-navy-shell"><Icon className="mt-0.5 size-6 shrink-0 text-top-bar" aria-hidden="true" />{g.title}</h2>
      <p className="mt-1 text-slate-800">{g.tagline}</p>
      <p className="text-sm text-slate-600">{g.sub}</p>
    </>
  );
}

export default async function PortalGateways() {
  const homes = await housingList({ sort: "newest" });
  const items = homes.ok ? homes.data.items.slice(0, 3) : [];
  return (
    <div className="space-y-4">
      <section className={box}>
        <Head g={housing} Icon={House} />
        {items.length > 0 && <div className="mt-4"><ListingGrid items={items} apiBase={publicApiBase()} /></div>}
        <div className={row}><Link href={housing.href} className={btnPrimary}>{housing.cta}</Link></div>
      </section>
      <section className={box}>
        <Head g={jobs} Icon={BriefcaseBusiness} />
        <ul role="list" className="mt-3 space-y-1">
          {JOBS_TOOLS.map((j) => (
            <li key={j.href}><Link href={j.href} className="inline-flex min-h-12 items-center gap-2 font-semibold text-top-bar underline underline-offset-2"><Check className="size-5 shrink-0" aria-hidden="true" />{j.label}</Link></li>
          ))}
        </ul>
        <div className={row}><Link href={jobs.href} className={btnPrimary}>{jobs.cta}</Link></div>
      </section>
      <section className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className={box}>
          <Head g={travel} Icon={Bus} />
          <p className="mt-3 text-slate-800">{TRAVEL_COPY}</p>
          <div className={row}><Link href={travel.href} className={btnPrimary}>{travel.cta}</Link></div>
        </div>
        <div className={`${box} flex flex-col items-center justify-between gap-5`}>
          <PassMock />
          <a href={PASS_PREVIEW.href} className={btnOutline}>{PASS_PREVIEW.label}</a>
        </div>
      </section>
    </div>
  );
}
