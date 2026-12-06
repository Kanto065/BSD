import Link from "next/link";
import { apiGet, publicApiBase } from "@/lib/api";
import MyBayConnectPreview from "@/components/hub/MyBayConnectPreview";
import { getLang } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import { CHIPS, FAQ, HOME, MORE_CHIPS, hitHref, type SearchModule, type SearchResult } from "@/lib/hub-home";
import type { DropIn } from "@/lib/resources";
import { SITES } from "@/lib/site";
import HeroSlider from "@/components/hub/home/HeroSlider";
import SmartSearch from "@/components/hub/home/SmartSearch";
import PersonalHubs from "@/components/hub/home/PersonalHubs";
import MyArea from "@/components/hub/home/MyArea";
import OrgCards from "@/components/hub/home/OrgCards";
import CreatePost from "@/components/hub/home/CreatePost";
import BlurText from "@/components/rb/BlurText";
import Waves from "@/components/rb/Waves";
import Constellation from "@/components/hub/home/Constellation";
import OneAccountStory from "@/components/hub/home/OneAccountStory";
import CountUp from "@/components/rb/CountUp";
import Reveal from "@/components/Reveal";
import { ModuleTile, plain } from "@/components/hub/modules";
import { ArrowRight, Check, ChevronDown, Plus, Trash2 } from "lucide-react";

// bayconnect.uk homepage, Sections 1 to 9 of the client's homepage specification in its order. Counters are real
// database counts from the API, never the document's sample numbers.
export const dynamic = "force-dynamic";

type Stats = Record<keyof typeof HOME.stats, number>;

const ACCOUNT = `${SITES.bsd.origin}/account`;
const h2 = "font-heading text-2xl font-semibold tracking-tight sm:text-3xl text-navy-shell dark:text-white";
const wrap = "mx-auto max-w-6xl px-4 py-12 sm:px-6";
const solid = "press inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 font-semibold text-navy-shell hover:bg-slate-100";
const chip = "press inline-flex min-h-12 items-center gap-2 rounded-full bg-slate-100 py-1 pl-1 pr-4 text-sm font-medium text-navy-shell hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700";
const ghost = "press inline-flex min-h-12 items-center justify-center rounded-full px-6 font-semibold text-white ring-1 ring-white/60 hover:bg-white/10";

function Go({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return href.startsWith("/") || href.startsWith("#") ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
}

export default async function Page() {
  const lang = await getLang();
  const apiBase = publicApiBase();
  const [stats, trend, drops] = await Promise.all([
    apiGet<Stats>("/hub/stats", { revalidate: 300 }),
    apiGet<SearchResult>("/hub/search?modules=jobs,housing,events,voice&limit=3", { revalidate: 60 }),
    apiGet<{ items: DropIn[] }>("/resources/dropins"),
  ]);
  const trending = (m: SearchModule) => (trend.ok ? trend.data.groups.find((g) => g.module === m)?.items ?? [] : []);
  const moreHref: Record<string, string> = { jobs: "/jobs#feed", housing: "/housing/search", events: "/events#feed", voice: "/community-voice#qa" };

  return (
    <main>
      {/* SECTION 1: Hero. The sea of Swansea Bay below, one account connecting every service on the right. */}
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 pb-12 pt-10 text-white sm:pb-16">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[70%] [mask-image:linear-gradient(to_bottom,transparent,black_45%)]">
          <Waves lineColor="#0d9488" accentColor="#38bdf8" spacing={14} amplitude={26} speed={0.6} opacity={0.55} rotation={-4} dpr={1} clickRipple={false} />
        </div>
        <div className="mx-auto max-w-6xl">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <BlurText as="h1" text={t(HOME.headline, lang)} trigger="load" animateBy="words" delay={60} className="max-w-[22ch] font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-5xl" />
              <p className="mt-5 max-w-[50ch] text-lg text-slate-300 motion-safe:animate-rise [animation-delay:500ms]">{t(HOME.sub, lang)}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3 motion-safe:animate-rise [animation-delay:650ms]">
                <Link href="#hubs" className={solid}>{t(HOME.ctaExplore, lang)}<ArrowRight className="ml-2 size-4" aria-hidden="true" /></Link>
                <CreatePost label={plain(t(HOME.ctaPost, lang))} className={ghost} />
                <a href={SITES.card.origin} className="inline-flex min-h-12 items-center px-2 font-medium text-amber-200 underline-offset-4 hover:underline">{t(HOME.ctaPass, lang)}</a>
              </div>
              <div className="mt-8 max-w-md opacity-90">
                <HeroSlider apiBase={apiBase} />
              </div>
            </div>
            <Constellation />
          </div>
          <div className="mt-10">
            <SmartSearch apiBase={apiBase} />
          </div>
        </div>
      </section>

      {/* SECTION 2: Quick action chips */}
      <nav aria-label={t(HOME.chipsLabel, lang)} className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <ul role="list" className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-3 sm:flex-wrap sm:px-6">
          {CHIPS.map((c) => (
            <li key={c.label.en} className="shrink-0">
              <Go href={c.href} className={chip}>{c.mod && <ModuleTile m={c.mod} size="sm" />}{t(c.label, lang)}</Go>
            </li>
          ))}
          <li className="relative shrink-0">
            <details className="group">
              <summary className={`${chip} cursor-pointer list-none pl-4`}>{t(HOME.more, lang)}<ChevronDown className="size-4 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" /></summary>
              <ul role="list" className="absolute right-0 z-20 mt-1 w-56 rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200 motion-safe:animate-menu-in dark:bg-slate-900 dark:ring-slate-700">
                <li><Link href="#hubs" className="flex min-h-12 items-center rounded-lg px-3 text-sm font-medium text-top-bar hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800">{t(HOME.seeAll, lang)}</Link></li>
                {MORE_CHIPS.map((c) => (
                  <li key={c.label.en}><Go href={c.href} className="flex min-h-12 items-center gap-2 rounded-lg px-2 text-sm font-medium text-navy-shell hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800">{c.mod ? <ModuleTile m={c.mod} size="sm" /> : <span className="inline-flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Trash2 className="size-4" aria-hidden="true" /></span>}{t(c.label, lang)}</Go></li>
                ))}
              </ul>
            </details>
          </li>
        </ul>
      </nav>

      {/* Why BayConnect, told by scrolling */}
      <OneAccountStory />

      {/* SECTIONS 3 and 4: hub cards, reordered by the first sign-in card */}
      <PersonalHubs apiBase={apiBase} />

      {/* SECTION 5: My Area */}
      <section id="my-area" aria-labelledby="my-area-h" className="scroll-mt-24">
        <Reveal className={wrap}>
          <h2 id="my-area-h" className={h2}>{t(HOME.areaTitle, lang)}</h2>
          <p className="mt-1 text-slate-700 dark:text-slate-300">{t(HOME.areaSub, lang)}</p>
          <div className="mt-5"><MyArea apiBase={apiBase} /></div>
        </Reveal>
      </section>

      {/* SECTION 6: Community organisations */}
      <section id="orgs" aria-labelledby="orgs-h" className="scroll-mt-24 bg-white dark:bg-slate-950">
        <Reveal className={wrap}>
          <h2 id="orgs-h" className={h2}>{t(HOME.orgTitle, lang)}</h2>
          <p className="mt-1 max-w-[65ch] text-slate-700 dark:text-slate-300">{t(HOME.orgSub, lang)}</p>
          <div className="mt-5"><OrgCards drops={drops.ok ? drops.data.items : []} /></div>
          <Link href="/resources#orgs" className="press mt-5 inline-flex min-h-12 items-center rounded-full border-2 border-top-bar px-6 font-semibold text-top-bar hover:bg-slate-100 dark:border-sky-300 dark:text-sky-300 dark:hover:bg-slate-800">{t(HOME.orgAll, lang)}</Link>
        </Reveal>
      </section>

      {/* SECTION 7: My BayConnect preview (signed in only) */}
      <MyBayConnectPreview apiBase={apiBase} />

      {/* SECTION 8: Community pulse */}
      <section aria-labelledby="pulse-h">
        <Reveal className={wrap}>
          <h2 id="pulse-h" className={h2}>{t(HOME.pulseTitle, lang)}</h2>
          {stats.ok && (
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-slate-200 py-6 sm:grid-cols-4 lg:grid-cols-7 dark:border-slate-800">
              {(Object.keys(HOME.stats) as (keyof Stats)[]).map((k) => (
                <div key={k} className="flex flex-col-reverse">
                  <dt className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t(HOME.stats[k], lang)}</dt>
                  <dd className="font-heading text-3xl font-semibold tabular-nums text-navy-shell dark:text-white"><CountUp to={stats.data[k] ?? 0} separator="," duration={1.6} /></dd>
                </div>
              ))}
            </dl>
          )}
          <ul role="list" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(["jobs", "housing", "events", "voice"] as const).map((m) => (
              <li key={m} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-2 font-heading font-semibold text-navy-shell dark:text-white"><ModuleTile m={m} size="sm" />{t(HOME.trending[m], lang)}</h3>
                {trending(m).length ? (
                  <ul role="list" className="mt-1 flex-1">
                    {trending(m).map((h) => <li key={h.id}><Go href={hitHref(h)} className="flex min-h-12 items-center text-sm font-semibold text-top-bar hover:underline dark:text-sky-300">{h.title}</Go></li>)}
                  </ul>
                ) : (
                  <p className="mt-1 flex-1 text-sm text-slate-700 dark:text-slate-300">{t(HOME.nothingYet, lang)}</p>
                )}
                <Link href={moreHref[m]!} className="mt-2 inline-flex min-h-12 items-center gap-1 text-sm font-medium text-top-bar hover:underline dark:text-sky-300">{t(HOME.seeMore, lang)}<ArrowRight className="size-4" aria-hidden="true" /></Link>
              </li>
            ))}
          </ul>
          <ul role="list" aria-label={t(HOME.trustLabel, lang)} className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            {HOME.trust.map((x) => <li key={x.en} className="inline-flex items-center gap-1.5"><Check className="size-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />{plain(t(x, lang))}</li>)}
          </ul>
        </Reveal>
      </section>

      {/* SECTION 9: Call to action, FAQ and the 8 pillars */}
      <section aria-labelledby="join-h" className="bg-top-bar px-4 py-12 text-white">
        <div className="mx-auto max-w-5xl text-center">
          <h2 id="join-h" className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">{t(HOME.joinTitle, lang)}</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a href={ACCOUNT} className={solid}>{t(HOME.join, lang)}</a>
            <a href={ACCOUNT} className={ghost}>{t(HOME.create, lang)}</a>
            <Link href="#hubs" className={ghost}>{t(HOME.exploreServices, lang)}</Link>
          </div>
        </div>
      </section>
      <section aria-labelledby="faq-h">
        <Reveal className={wrap}>
          <h2 id="faq-h" className={h2}>{t(HOME.faqTitle, lang)}</h2>
          <div className="mt-4 space-y-2">
            {FAQ.map((f) => (
              <details key={f.q.en} className="group rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-semibold text-navy-shell dark:text-white">
                  {t(f.q, lang)}<Plus className="size-5 shrink-0 text-slate-500 group-open:rotate-45 motion-safe:transition-transform" aria-hidden="true" />
                </summary>
                <div className="px-4 pb-4">
                  <p className="text-slate-700 dark:text-slate-300">{t(f.a, lang)}</p>
                  <Link href={f.href} className="mt-1 inline-flex min-h-12 items-center font-semibold text-top-bar underline dark:text-sky-300">{t(f.cta, lang)}</Link>
                </div>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center font-heading text-sm font-medium text-top-bar dark:text-sky-300">{t(HOME.pillars, lang)}</p>
        </Reveal>
      </section>
    </main>
  );
}
