
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import HeroScene from "@/components/hub/HeroScene";
import { btnGhostDark, btnLight, btnOutline, Faq } from "@/components/hub/ui";
import { Section, tile } from "@/components/care/ui";
import CoverBadges from "@/components/jobs/CoverBadges";
import Dashboard from "@/components/jobs/Dashboard";
import JobCard from "@/components/jobs/JobCard";
import Journey from "@/components/jobs/Journey";
import AreaFilters from "@/components/search/AreaFilters";
import DetectZone from "@/components/search/DetectZone";
import SuggestInput from "@/components/search/SuggestInput";
import { apiGet, publicApiBase } from "@/lib/api";
import { cleanDistrict, districtLabel, districtOfArea } from "@/lib/areas";
import { COVER_COPY } from "@/lib/jobs-extras";
import { JOB_GUIDES } from "@/lib/jobs-guides";
import { NEAR_MILES } from "@/lib/market-api";
import type { Cover } from "@/components/jobs/Cover";
import {
  BENEFITS, CAREER_CENTRE, CHIPS, CTAS, EMPLOYER_ZONE, FAQ, FEED, HERO, JOURNEY, PATHWAY, TABS, TOOLS, TRAINING_CHIPS, TRAINING_HEAD, TRUST_RIBBON,
  feedHref, jobMeta, listJobs, pounds, trainingList,
} from "@/lib/jobs-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jobs, Skills & Career | BayConnect" };

const FILTER_KEYS = ["track", "category", "zone", "district", "area", "from", "miles", "q", "visaSafe", "hiringNow", "trust", "page"] as const;
const chip = (on: boolean) => `press inline-flex min-h-12 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-inset ring-slate-300"}`;
const field = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const flabel = "block text-sm font-semibold text-slate-800";
const h2 = "font-heading text-2xl font-bold text-navy-shell";
const lead = "mt-1 max-w-[65ch] text-slate-700";

function Skeleton() {
  return (
    <div role="status" aria-label="Loading jobs" className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="relative h-56 overflow-hidden rounded-2xl bg-slate-200/70">
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-shimmer motion-reduce:hidden" />
        </div>
      ))}
    </div>
  );
}

/** The results load on their own, so the page and its filters show at once with card skeletons in their place. */
async function Feed({ p, page }: { p: Record<string, string>; page: number }) {
  const { area, ...api } = p;
  const district = p.district || districtOfArea(area);
  const jobs = await listJobs(new URLSearchParams({ ...api, ...(district ? { district } : {}) }).toString());
  if (!jobs.ok) return <p role="status" className="mt-4 text-slate-700">Jobs could not be loaded just now. Please try again in a moment.</p>;
  const { items, pageSize, total } = jobs.data;
  if (!items.length) return <p role="status" className="mt-4 text-slate-700">No opportunities match yet.{Object.keys(p).length > 0 && <> Try fewer filters, or <Link className="press inline-flex min-h-12 items-center font-semibold underline" href="/jobs">clear them</Link>.</>}</p>;
  return (
    <>
      {p.from && <p role="status" className="mt-4 text-sm font-semibold text-slate-800">Within {p.miles} miles of {districtLabel(p.from)}</p>}
      <ul role="list" className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">{items.map((j) => <JobCard key={j.id} job={j} />)}</ul>
      <p className="mt-3 text-xs text-slate-600">1-Tap Profile Apply shares your name, email, phone and postcode area with the employer. {FEED.gdpr}</p>
      {(page > 1 || page * pageSize < total) && (
        <nav aria-label="Pages" className="mt-4 flex gap-3">
          {page > 1 && <Link className={btnOutline} href={feedHref({ ...p, page: String(page - 1) })}>Previous</Link>}
          {page * pageSize < total && <Link className={btnOutline} href={feedHref({ ...p, page: String(page + 1) })}>Next</Link>}
        </nav>
      )}
    </>
  );
}

function JobRow({ href, title, line }: { href: string; title: string; line?: string }) {
  const children = (
    <>
      <span className="min-w-0 font-semibold text-navy-shell">
        {title}
        {line && <span className="block truncate text-sm font-normal text-slate-600">{line}</span>}
      </span>
      <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
    </>
  );
  const className = `${tile} hover:border-top-bar`;
  return /^https?:/.test(href)
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <Link href={href} className={className}>{children}</Link>;
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const p: Record<string, string> = {};
  for (const k of FILTER_KEYS) {
    const v = sp[k];
    if (typeof v === "string" && v) p[k] = v;
  }
  for (const k of ["district", "from"] as const) {
    const d = cleanDistrict(p[k]);
    if (d) p[k] = d;
    else delete p[k];
  }
  if (p.from) p.miles = NEAR_MILES.find((m) => m === p.miles) ?? "5";
  else delete p.miles;
  const apiBase = publicApiBase();
  const [meta, courses, covers] = await Promise.all([jobMeta(), trainingList(), apiGet<{ items: Cover[] }>("/jobs/cover")]);
  const page = Number(p.page ?? 1) || 1;
  const withParam = (k: string, v: string) => ({ ...p, [k]: v, page: "" });

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="jobs" />
        <div className="mx-auto max-w-5xl">
          <h1 className="max-w-[26ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{HERO.h1}</h1>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href="#feed" className={btnLight}>{CTAS[0].label}</a>
            <Link href={CTAS[2].href} className={btnGhostDark}>{CTAS[2].label}</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-labelledby="journey-h">
          <h2 id="journey-h" className={h2}>{JOURNEY.title}</h2>
          <p className={`${lead} mb-4`}>{JOURNEY.tagline}</p>
          <Journey apiBase={apiBase} />
        </section>
        <section id="feed" aria-labelledby="feed-h" className="scroll-mt-24">
          <h2 id="feed-h" className={h2}>{FEED.title}</h2>
          <form action="/jobs#feed" method="get" role="search" className="mt-4 space-y-3">
            {p.track && <input type="hidden" name="track" value={p.track} />}
            <div className="flex flex-col gap-2 sm:flex-row">
              <SuggestInput source="jobs" apiBase={apiBase} id="jobs-q" label="Search jobs" placeholder={HERO.placeholder} defaultValue={p.q ?? ""} />
              <div className="flex items-start gap-2">
                <input type="hidden" name="from" defaultValue={p.from ?? ""} />
                <DetectZone field="from" label="Near Me" />
                <button type="submit" className="press min-h-12 flex-1 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Search</button>
              </div>
            </div>
            <details open={Boolean(p.zone || p.district || p.area || p.from || p.hiringNow || p.trust)}>
              <summary className="press flex min-h-12 w-fit cursor-pointer items-center gap-2 font-semibold text-top-bar">
                <ChevronRight className="size-4 shrink-0" aria-hidden="true" />More Filters
              </summary>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <AreaFilters id="j" zone={p.zone} district={p.district} area={p.area} field={field} label={flabel} />
                <label className={flabel}>Near Me Radius
                  <select name="miles" defaultValue={p.miles ?? "5"} className={field}>{NEAR_MILES.map((m) => <option key={m} value={m}>{m} miles</option>)}</select>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <DetectZone />
                <label className="flex min-h-12 items-center gap-2 text-sm"><input type="checkbox" name="hiringNow" value="true" defaultChecked={!!p.hiringNow} className="size-5" />Hiring Now</label>
                <label className="flex min-h-12 items-center gap-2 text-sm"><input type="checkbox" name="trust" value="true" defaultChecked={!!p.trust} className="size-5" />Trust Badge</label>
              </div>
            </details>
          </form>
          <nav aria-label="Job tracks" className="mt-4">
            <ul role="list" className="flex flex-wrap gap-2">
              {TABS.map((t) => (
                <li key={t.key}>
                  <Link href={feedHref(withParam("track", t.key))} aria-current={(p.track ?? "") === t.key ? "page" : undefined} className={chip((p.track ?? "") === t.key)}>{t.label}</Link>
                </li>
              ))}
              <li><Link href="/jobs/training" className={chip(false)}>Free Courses</Link></li>
            </ul>
          </nav>
          <ul role="list" aria-label="Quick filters" className="mt-2 flex flex-wrap gap-2">
            {CHIPS.map((c) => {
              const on = p[c.param] === c.value;
              return <li key={c.label}><Link href={feedHref(withParam(c.param, on ? "" : c.value))} aria-current={on ? "true" : undefined} className={chip(on)}>{c.label}</Link></li>;
            })}
          </ul>
          {meta.ok && (meta.data.opportunities > 0 || meta.data.verifiedEmployers > 0) && (
            <p className="mt-4 text-sm text-slate-700">{meta.data.opportunities} Opportunities Listed, {meta.data.verifiedEmployers} Verified Employers</p>
          )}
          <Suspense key={JSON.stringify(p)} fallback={<Skeleton />}><Feed p={p} page={page} /></Suspense>
        </section>

        <Dashboard apiBase={apiBase} />

        <section id="tools" aria-labelledby="tools-h" className="scroll-mt-24">
          <h2 id="tools-h" className={h2}>{TOOLS.title}</h2>
          <p className={lead}>{TOOLS.tagline}</p>
          <ul role="list" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TOOLS.cards.map((x) => <li key={x.label}><JobRow href={x.href} title={x.label} line={x.line} /></li>)}
          </ul>
          <p className="mt-2 text-sm text-slate-600">{TOOLS.powered}</p>
        </section>

        <section aria-labelledby="train-h">
          <h2 id="train-h" className={h2}>{TRAINING_HEAD.title}</h2>
          <p className={lead}>{TRAINING_HEAD.tagline}</p>
          <ul role="list" className="mt-4 flex flex-wrap gap-2">
            {TRAINING_CHIPS.filter((x) => x.key).map((x) => <li key={x.key}><Link href={`/jobs/training?category=${x.key}`} className={chip(false)}>{x.label}</Link></li>)}
          </ul>
          <ul role="list" className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
            {courses.ok && courses.data.items.slice(0, 4).map((x) => <li key={x.id}><JobRow href={x.applyUrl} title={x.title} line={x.provider} /></li>)}
            {JOB_GUIDES.slice(0, 3).map((g) => <li key={g.slug}><JobRow href={`/jobs/training/guides/${g.slug}`} title={g.title} line="Self-Help Guide" /></li>)}
          </ul>
          <Link href="/jobs/training" className={`${btnOutline} mt-4`}>All training</Link>
          <p className="mt-4 text-sm text-slate-600">{TRAINING_HEAD.powered}</p>
          <p role="note" className="mt-2 rounded-xl bg-amber-50 p-4 text-sm text-slate-900 ring-1 ring-amber-300">{TRAINING_HEAD.notice}</p>
        </section>

        <section aria-labelledby="centre-h">
          <h2 id="centre-h" className={h2}>{CAREER_CENTRE.title}</h2>
          <p className={lead}>{CAREER_CENTRE.tagline}</p>
          <ul role="list" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CAREER_CENTRE.cards.map((x) => <li key={x.label}><JobRow href={x.href} title={x.label} line={x.line} /></li>)}
          </ul>
        </section>

        <section aria-labelledby="cover-h">
          <h2 id="cover-h" className={h2}>{COVER_COPY.title}</h2>
          <p className={`${lead} mb-3`}>{COVER_COPY.tagline}</p>
          <CoverBadges />
          {covers.ok && covers.data.items.length > 0 && (
            <ul role="list" className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
              {covers.data.items.slice(0, 4).map((x) => <li key={x.id}><JobRow href="/jobs/cover" title={x.title} line={`${pounds(x.payPence)} / Hr · ${x.employer.name} (${x.postcodeDistrict})`} /></li>)}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/jobs/cover" className={btnOutline}>See Shift Cover</Link>
            <Link href="/jobs/cover#swaps" className={btnOutline}>Swap a Shift</Link>
          </div>
        </section>

        <section aria-labelledby="path-h">
          <h2 id="path-h" className={h2}>{PATHWAY.title}</h2>
          <p className={lead}>{PATHWAY.tagline}</p>
          <ol className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {PATHWAY.milestones.map((m) => <li key={m} className="rounded-2xl bg-white p-4 font-semibold text-navy-shell ring-1 ring-slate-200">{m}</li>)}
          </ol>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/volunteer" className={btnOutline}>See My Volunteer Hours</Link>
            <Link href="/jobs/cv" className={btnOutline}>Add Hours to My CV</Link>
            <Link href="/portal/newcomers" className={btnOutline}>Newcomer Settlement Guide</Link>
          </div>
          <p className="mt-3 text-sm text-slate-600">{PATHWAY.note}</p>
        </section>

        <section aria-labelledby="emp-h">
          <h2 id="emp-h" className={h2}>{EMPLOYER_ZONE.title}</h2>
          <ul role="list" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <li><JobRow href="/jobs/post" title="Post Vacancy" /></li>
            <li><JobRow href="/jobs/employer" title="Manage Applicants" /></li>
          </ul>
        </section>
      </div>

      <Section title={TRUST_RIBBON.caption} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TRUST_RIBBON.pills.map((label) => (
            <li key={label} className="flex items-center gap-2 font-semibold text-navy-shell">
              <Check className="size-5 shrink-0 text-teal-700" aria-hidden="true" />{label}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={FAQ.title}>
        <Faq items={FAQ.items.filter((item) => !item.a.startsWith("CLIENT-REVIEW:"))} />
      </Section>

      <Section title={BENEFITS.title} tint>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.cards.map((c) => <li key={c.href}><JobRow href={c.href} title={c.label} /></li>)}
        </ul>
      </Section>
    </main>
  );
}
