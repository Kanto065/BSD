import HeroScene from "@/components/hub/HeroScene";
import type { Metadata } from "next";
import Link from "next/link";
import Dashboard from "@/components/jobs/Dashboard";
import JobCard from "@/components/jobs/JobCard";
import { CourseCard } from "@/components/jobs/CourseCard";
import { publicApiBase } from "@/lib/api";
import {
  BENEFITS, CATEGORY_CARDS, CHIPS, CTAS, EMPLOYER_ZONE, FAQ, FEED, FINAL_CTA, HERO, JOURNEY, MINI_RIBBON, TABS, TRAINING_HEAD, TRUST_RIBBON, ZONES,
  feedHref, jobMeta, listJobs, trainingList,
} from "@/lib/jobs-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jobs, Skills & Career | BayConnect" };

const FILTER_KEYS = ["track", "category", "zone", "district", "q", "visaSafe", "hiringNow", "trust", "page"] as const;
const chip = (on: boolean) => `press inline-flex min-h-12 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-900 ring-1 ring-slate-300"}`;
const field = "min-h-12 rounded-lg border border-slate-300 bg-white px-3 text-base";
const card = "card-lift flex min-h-12 items-center rounded-xl border border-slate-200 bg-white p-4 font-semibold text-navy-shell hover:border-top-bar";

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
  const without = (k: string) => ({ ...p, [k]: "", page: "" });
  const apiBase = publicApiBase();

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-10 text-white sm:py-14">
        <HeroScene mod="jobs" />
        <div className="mx-auto max-w-5xl">
          <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">{HERO.pill}</p>
          <p className="mt-3 text-lg font-medium text-teal-300">{HERO.slogan}</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-5xl">{HERO.h1}</h1>
          <p className="mt-3 max-w-[60ch] text-slate-200">{HERO.sub}</p>
          <p className="mt-3 max-w-[60ch] text-sm text-slate-300">{HERO.oneAccount}</p>

          <nav aria-label="Job tracks" className="-mx-4 mt-6 overflow-x-auto px-4">
            <ul role="list" className="flex gap-2">
              {TABS.map((t) => (
                <li key={t.key}>
                  <Link href={feedHref(t.key ? withParam("track", t.key) : without("track"))} aria-current={(p.track ?? "") === t.key ? "page" : undefined} className={chip((p.track ?? "") === t.key)}>{t.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <form action="/jobs" method="get" className="mt-4 space-y-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/15">
            {p.track && <input type="hidden" name="track" value={p.track} />}
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="flex-1"><span className="sr-only">Search</span>
                <input name="q" defaultValue={p.q ?? ""} placeholder={HERO.placeholder} className={`${field} w-full text-slate-900`} />
              </label>
              <button type="submit" className="press min-h-12 rounded-full bg-impact-teal px-6 text-base font-semibold text-slate-950 hover:bg-teal-300">Search</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <label><span className="sr-only">Zone</span>
                <select name="zone" defaultValue={p.zone ?? ""} className={`${field} text-slate-900`}>
                  <option value="">All zones</option>
                  {ZONES.map((z) => <option key={z.slug} value={z.slug}>{z.label}</option>)}
                </select>
              </label>
              <label><span className="sr-only">Postcode district</span>
                <input name="district" defaultValue={p.district ?? ""} placeholder="Postcode e.g. SA1" maxLength={4} className={`${field} w-40 text-slate-900`} />
              </label>
              <label className="flex min-h-12 items-center gap-2 text-sm"><input type="checkbox" name="hiringNow" value="true" defaultChecked={!!p.hiringNow} className="h-5 w-5" />Hiring Now</label>
              <label className="flex min-h-12 items-center gap-2 text-sm"><input type="checkbox" name="trust" value="true" defaultChecked={!!p.trust} className="h-5 w-5" />Trust Badge</label>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={CTAS[0].href} className="press inline-flex min-h-12 items-center rounded-full bg-white px-5 font-semibold text-navy-shell">{CTAS[0].label}</Link>
            <Link href={CTAS[1].href} className="press inline-flex min-h-12 items-center rounded-full border border-white/40 px-5 font-semibold">{CTAS[1].label}</Link>
            <Link href={CTAS[2].href} className="press inline-flex min-h-12 items-center rounded-full border border-white/40 px-5 font-semibold">{CTAS[2].label}</Link>
          </div>
          <ul role="list" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-200">{MINI_RIBBON.map((r) => <li key={r}>&#10003; {r}</li>)}</ul>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-label="Quick filters">
          <ul role="list" className="-mx-4 flex gap-2 overflow-x-auto px-4">
            {CHIPS.map((c) => {
              const on = p[c.param] === c.value;
              return <li key={c.label}><Link href={feedHref(on ? without(c.param) : withParam(c.param, c.value))} aria-pressed={on} className={chip(on)}>{c.label}</Link></li>;
            })}
          </ul>
          {/* Real counts from the database. */}
          <p className="mt-4 text-base font-semibold text-navy-shell" aria-live="polite">
            {meta.ok ? `${meta.data.opportunities} Opportunities Listed, ${meta.data.verifiedEmployers} Verified Employers, ${meta.data.coverage} Coverage` : "SA1–SA34 Coverage"}
          </p>
        </section>

        <section aria-labelledby="journey-h">
          <h2 id="journey-h" className="font-heading text-2xl font-bold text-navy-shell">{JOURNEY.title}</h2>
          <p className="mt-1 text-slate-700">{JOURNEY.tagline}</p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {JOURNEY.steps.map((s, i) => <li key={s} className="rounded-xl bg-white p-3 text-center text-sm font-semibold text-navy-shell ring-1 ring-slate-200">{i + 1}. {s}</li>)}
          </ol>
        </section>

        <section aria-labelledby="cats-h">
          <h2 id="cats-h" className="font-heading text-2xl font-bold text-navy-shell">Browse Opportunity Categories</h2>
          <p className="mt-1 text-slate-700">{CATEGORY_CARDS.tagline}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_CARDS.cards.map((c) => <li key={c.label}><Link href={c.href} className={card}>{c.label}</Link></li>)}
          </ul>
        </section>

        <section id="feed" aria-labelledby="feed-h" className="scroll-mt-24">
          <h2 id="feed-h" className="font-heading text-2xl font-bold text-navy-shell">{FEED.title}</h2>
          <p className="mt-1 text-slate-700">{FEED.tagline}</p>
          {!jobs.ok ? (
            <p role="status" className="mt-4 rounded-xl bg-white p-4 text-slate-700 ring-1 ring-slate-200">Jobs could not be loaded just now. Please try again in a moment.</p>
          ) : jobs.data.items.length === 0 ? (
            <p role="status" className="mt-4 rounded-xl bg-white p-4 text-slate-700 ring-1 ring-slate-200">No opportunities match yet. Try fewer filters, or <Link className="font-semibold underline" href="/jobs">clear them</Link>.</p>
          ) : (
            <>
              <ul role="list" className="mt-4 grid gap-4 md:grid-cols-2">{jobs.data.items.map((j) => <JobCard key={j.id} job={j} />)}</ul>
              <div className="mt-6 flex gap-3">
                {page > 1 && <Link className={chip(false)} href={feedHref({ ...p, page: String(page - 1) })}>Previous</Link>}
                {page * jobs.data.pageSize < jobs.data.total && <Link className={chip(false)} href={feedHref({ ...p, page: String(page + 1) })}>Next</Link>}
              </div>
            </>
          )}
        </section>

        <Dashboard apiBase={apiBase} />

        <section aria-labelledby="train-h">
          <h2 id="train-h" className="font-heading text-2xl font-bold text-navy-shell">{TRAINING_HEAD.title}</h2>
          <p className="mt-1 text-slate-700">{TRAINING_HEAD.tagline}</p>
          {courses.ok && courses.data.items.length > 0 ? (
            <ul role="list" className="mt-4 grid gap-4 md:grid-cols-2">{courses.data.items.slice(0, 4).map((c) => <CourseCard key={c.id} c={c} />)}</ul>
          ) : (
            <p className="mt-4 text-slate-700">No courses are listed yet.</p>
          )}
          <Link href="/jobs/training" className="press mt-4 inline-flex min-h-12 items-center rounded-full border border-slate-300 bg-white px-5 font-semibold text-slate-900">All training</Link>
          <ul role="list" className="mt-6 flex flex-wrap gap-2">
            {[["/jobs/cv", "Build Free UK CV"], ["/jobs/cover-letter", "Cover Letter Builder"], ["/jobs/vault", "Right to Work Vault"], ["/jobs/cover", "Emergency Shift Cover"]].map(([h, l]) => <li key={h}><Link href={h!} className="press inline-flex min-h-12 items-center rounded-full bg-white px-5 font-semibold text-navy-shell ring-1 ring-slate-300">{l}</Link></li>)}
          </ul>
        </section>

        <section id="tools" aria-labelledby="tools-h" className="scroll-mt-24">
          <h2 id="tools-h" className="font-heading text-2xl font-bold text-navy-shell">UK CV & Career Tools</h2>
          {/* CLIENT-REVIEW: the CV builder, cover letter and Right to Work vault are separate later tasks. */}
          <p className="mt-1 text-slate-700">The free CV builder, cover letter builder and Right to Work vault are coming soon.</p>
        </section>

        <section aria-labelledby="emp-h">
          <h2 id="emp-h" className="font-heading text-2xl font-bold text-navy-shell">{EMPLOYER_ZONE.title}</h2>
          <p className="mt-1 text-slate-700">{EMPLOYER_ZONE.tagline}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{EMPLOYER_ZONE.cards.map((c) => <li key={c.label}><Link href={c.href} className={card}>{c.label}</Link></li>)}</ul>
        </section>

        <section aria-labelledby="ben-h">
          <h2 id="ben-h" className="font-heading text-2xl font-bold text-navy-shell">{BENEFITS.title}</h2>
          <p className="mt-1 text-slate-700">{BENEFITS.tagline}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{BENEFITS.cards.map((c) => <li key={c.label}><a href={c.href} className={card}>{c.label}</a></li>)}</ul>
        </section>

        <section aria-labelledby="faq-h">
          <h2 id="faq-h" className="font-heading text-2xl font-bold text-navy-shell">{FAQ.title}</h2>
          <p className="mt-1 max-w-[65ch] text-slate-700">{FAQ.tagline}</p>
          <div className="mt-4 space-y-2">
            {FAQ.items.map((f) => (
              <details key={f.q} className="rounded-xl bg-white ring-1 ring-slate-200">
                <summary className="flex min-h-12 cursor-pointer items-center px-4 py-2 font-semibold text-navy-shell">{f.q}</summary>
                <p className="px-4 pb-4 text-slate-800">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="cta-h" className="rounded-2xl bg-navy-shell p-6 text-white sm:p-8">
          <h2 id="cta-h" className="font-heading text-2xl font-bold">{FINAL_CTA.headline}</h2>
          <p className="mt-2 max-w-[60ch] text-slate-200">{FINAL_CTA.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {FINAL_CTA.buttons.map((b, i) => <Link key={b.label} href={b.href} className={`press inline-flex min-h-12 items-center rounded-full px-5 font-semibold ${i === 0 ? "bg-white text-navy-shell" : "border border-white/40"}`}>{b.label}</Link>)}
          </div>
        </section>

        <section aria-labelledby="trust-h">
          <h2 id="trust-h" className="font-heading text-sm font-bold tracking-wide text-top-bar">{TRUST_RIBBON.caption}</h2>
          <ul role="list" className="mt-3 flex flex-wrap gap-2">{TRUST_RIBBON.pills.map((t) => <li key={t} className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-slate-900 ring-1 ring-slate-300">&#10003; {t}</li>)}</ul>
        </section>
      </div>
    </main>
  );
}
