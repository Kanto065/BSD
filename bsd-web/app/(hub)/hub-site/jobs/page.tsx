
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import HeroScene from "@/components/hub/HeroScene";
import { btnGhostDark, btnLight, btnOutline, Faq } from "@/components/hub/ui";
import { Section, tile } from "@/components/care/ui";
import Dashboard from "@/components/jobs/Dashboard";
import { publicApiBase } from "@/lib/api";
import {
  BENEFITS, CHIPS, CTAS, EMPLOYER_ZONE, FAQ, FEED, HERO, TABS, TRAINING_HEAD, TRUST_RIBBON, ZONES,
  feedHref, jobMeta, listJobs, pounds, trainingList,
} from "@/lib/jobs-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jobs, Skills & Career | BayConnect" };

const FILTER_KEYS = ["track", "category", "zone", "district", "q", "visaSafe", "hiringNow", "trust", "page"] as const;
const chip = (on: boolean) => `press inline-flex min-h-12 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-inset ring-slate-300"}`;
const field = "min-h-12 rounded-lg border border-slate-300 bg-white px-3 text-base";
const h2 = "font-heading text-2xl font-bold text-navy-shell";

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
  const qs = new URLSearchParams(p).toString();
  const [meta, jobs, courses] = await Promise.all([jobMeta(), listJobs(qs), trainingList()]);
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

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
        <section id="feed" aria-labelledby="feed-h" className="scroll-mt-24">
          <h2 id="feed-h" className={h2}>{FEED.title}</h2>
          <form action="/jobs#feed" method="get" role="search" className="mt-4 space-y-3">
            {p.track && <input type="hidden" name="track" value={p.track} />}
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="min-w-0 flex-1"><span className="sr-only">Search</span>
                <input type="search" name="q" defaultValue={p.q ?? ""} placeholder={HERO.placeholder} className={`${field} w-full`} />
              </label>
              <button type="submit" className="press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Search</button>
            </div>
            <details open={Boolean(p.zone || p.district || p.hiringNow || p.trust)}>
              <summary className="press flex min-h-12 w-fit cursor-pointer items-center gap-2 font-semibold text-top-bar">
                <ChevronRight className="size-4 shrink-0" aria-hidden="true" />More Filters
              </summary>
              <div className="flex flex-wrap gap-2">
                <label><span className="sr-only">Zone</span>
                  <select name="zone" defaultValue={p.zone ?? ""} className={field}>
                    <option value="">All zones</option>
                    {ZONES.map((z) => <option key={z.slug} value={z.slug}>{z.label}</option>)}
                  </select>
                </label>
                <label><span className="sr-only">Postcode district</span>
                  <input name="district" defaultValue={p.district ?? ""} placeholder="Postcode e.g. SA1" maxLength={4} className={`${field} w-40`} />
                </label>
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
          {!jobs.ok ? (
            <p role="status" className="mt-4 text-slate-700">Jobs could not be loaded just now. Please try again in a moment.</p>
          ) : jobs.data.items.length === 0 ? (
            <p role="status" className="mt-4 text-slate-700">No opportunities match yet. Try fewer filters{qs ? <>, or <Link className="press inline-flex min-h-12 items-center font-semibold underline" href="/jobs">clear them</Link></> : null}.</p>
          ) : (
            <ul role="list" className="mt-4 grid gap-2 md:grid-cols-2">
              {jobs.data.items.map((j) => (
                <li key={j.id}><JobRow href={`/jobs/${j.id}`} title={j.title} line={`${pounds(j.payPence)} / Hr · ${j.employer.name} · ${j.postcodeDistrict}`} /></li>
              ))}
            </ul>
          )}
          {jobs.ok && (page > 1 || page * jobs.data.pageSize < jobs.data.total) && (
            <nav aria-label="Pages" className="mt-4 flex gap-3">
              {page > 1 && <Link className={btnOutline} href={feedHref({ ...p, page: String(page - 1) })}>Previous</Link>}
              {page * jobs.data.pageSize < jobs.data.total && <Link className={btnOutline} href={feedHref({ ...p, page: String(page + 1) })}>Next</Link>}
            </nav>
          )}
        </section>

        <section id="tools" aria-labelledby="tools-h" className="scroll-mt-24">
          <h2 id="tools-h" className={h2}>UK CV &amp; Career Tools</h2>
          <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2">
            <li><JobRow href={CTAS[1].href} title={CTAS[1].label} /></li>
            <li><JobRow href="/jobs/cover-letter" title="Cover Letter Builder" /></li>
            <li><JobRow href="/jobs/vault" title="Right to Work Vault" /></li>
            <li><JobRow href="/jobs/cover" title="Emergency Shift Cover" /></li>
          </ul>
        </section>

        <section aria-labelledby="train-h">
          <h2 id="train-h" className={h2}>{TRAINING_HEAD.title}</h2>
          {courses.ok && courses.data.items.length > 0 && (
            <ul role="list" className="mt-4 grid gap-2 md:grid-cols-2">
              {courses.data.items.slice(0, 4).map((c) => (
                <li key={c.id}><JobRow href={c.applyUrl} title={c.title} line={c.provider} /></li>
              ))}
            </ul>
          )}
          <Link href="/jobs/training" className={`${btnOutline} mt-4`}>All training</Link>
        </section>

        <section aria-labelledby="emp-h">
          <h2 id="emp-h" className={h2}>{EMPLOYER_ZONE.title}</h2>
          <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2">
            <li><JobRow href="/jobs/employer" title="Manage Applicants" /></li>
          </ul>
        </section>

        <Dashboard apiBase={publicApiBase()} />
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
