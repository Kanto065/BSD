import HeroScene from "@/components/hub/HeroScene";
import type { Metadata } from "next";
import Link from "next/link";
import { Award, HelpCircle, Megaphone, Search } from "lucide-react";
import VoiceCardView from "@/components/voice/VoiceCardView";
import VoiceSearch from "@/components/voice/VoiceSearch";
import { ProgressBar } from "@/components/voice/PetitionBits";
import { MODULES } from "@/lib/hub";
import {
  BADGES, CATEGORIES, FAQ, FEED, GUIDE_TITLES, IDEAS, IMPACT_NOTE, PETITION_RULES, SUBMODULES, VOICE, feedHref, threadPath, voiceChampions, voiceIdeas, voicePetitions, voicePosts, voicePulse,
} from "@/lib/voice-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Community Voice & Q&A | BayConnect" };

type Props = { searchParams: Promise<{ category?: string; q?: string; page?: string }> };

const chip = (on: boolean) => `press inline-flex min-h-12 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"}`;
const h2 = "font-heading text-2xl font-bold text-navy-shell";

export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
  const category = CATEGORIES.some((c) => c.key === sp.category) ? sp.category : undefined;
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const pageNo = Math.max(1, Number(sp.page) || 1);
  const [pulse, feed, lost, found, pets, champs, guides, ideas] = await Promise.all([
    voicePulse(),
    voicePosts({ category, q, page: String(pageNo), limit: "10" }),
    voicePosts({ type: "LOST", limit: "2" }),
    voicePosts({ type: "FOUND", limit: "2" }),
    voicePetitions(),
    voiceChampions(),
    voicePosts({ guides: "true", limit: "6" }),
    voiceIdeas(),
  ]);
  const converted = guides.ok ? guides.data.items : [];
  const pulseItems = pulse.ok
    ? [
        ["Active Discussions", pulse.data.discussions], ["Questions Answered", pulse.data.answered], ["Student Questions Solved", pulse.data.studentSolved],
        ["Housing Queries Solved", pulse.data.housingSolved], ["Jobs Questions Solved", pulse.data.jobsSolved], ["Active Community Contributors", pulse.data.contributors],
      ] as const
    : [];
  const spotlight = pets.ok ? pets.data.spotlight : [];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell px-4 py-12 text-white sm:py-16">
        <HeroScene mod="voice" />
        <div className="mx-auto max-w-5xl">
          <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide ring-1 ring-white/20">{VOICE.pill}</p>
          <h1 className="mt-4 max-w-[22ch] font-heading text-3xl font-bold tracking-tight sm:text-5xl">{VOICE.h1}</h1>
          <p className="mt-3 max-w-[60ch] text-lg text-slate-200">{VOICE.support}</p>
          <ul role="list" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-teal-200">{VOICE.ribbon.map((r) => <li key={r}>{r}</li>)}</ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/community-voice/ask" className="press inline-flex min-h-12 items-center rounded-full bg-white px-6 font-semibold text-navy-shell hover:bg-slate-100">Ask A Question</Link>
            <a href="#qa" className="press inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 font-semibold text-white hover:bg-white/10">Browse Community Discussions</a>
            <a href="#guides" className="press inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 font-semibold text-white hover:bg-white/10">Explore Knowledge Base</a>
          </div>
          <ul role="list" className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {SUBMODULES.map((s) => (
              <li key={s.label} className="shrink-0">
                <Link href={s.href} className="inline-flex min-h-12 items-center rounded-full bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/20">{s.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {spotlight.length > 0 && (
        <aside aria-label="Petition spotlight" className="bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
          <ul role="list" className="mx-auto flex max-w-5xl flex-wrap gap-x-6 text-sm">
            {spotlight.map((p) => <li key={p.ref}><Link href={threadPath(p)} className="inline-flex min-h-12 items-center font-semibold text-amber-950 hover:underline"><Megaphone className="mr-2 h-4 w-4" aria-hidden="true" />{p.title} ({p.count.toLocaleString("en-GB")} signatures)</Link></li>)}
          </ul>
        </aside>
      )}

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-labelledby="pulse">
          <h2 id="pulse" className={h2}>Community Pulse</h2>
          <p className="mt-1 text-slate-700">{VOICE.pulseTagline}</p>
          <ul role="list" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pulseItems.map(([label, n]) => (
              <li key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-3xl font-bold text-navy-shell">{n.toLocaleString("en-GB")}</p>
                <p className="text-sm text-slate-700">{label}</p>
              </li>
            ))}
            {!pulse.ok && <li className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">Live numbers are not available right now.</li>}
          </ul>
        </section>

        <section aria-labelledby="search">
          <h2 id="search" className={h2}>Search</h2>
          <p className="mt-1 mb-4 text-slate-700">{VOICE.searchTagline}</p>
          <VoiceSearch initial={q ?? ""} category={category ?? ""} />
        </section>

        <section aria-labelledby="help">
          <h2 id="help" className={h2}>{VOICE.helpHeading}</h2>
          <ul role="list" className="mt-3 flex gap-2 overflow-x-auto pb-2">
            <li><Link href={feedHref({ q })} className={chip(!category)}>All</Link></li>
            {CATEGORIES.map((c) => <li key={c.key}><Link href={feedHref({ category: c.key, q })} className={chip(category === c.key)}>{c.label}</Link></li>)}
          </ul>
        </section>

        <section id="qa" aria-labelledby="qa-h" className="scroll-mt-24">
          <h2 id="qa-h" className={h2}>{VOICE.qaTitle}</h2>
          <p className="mt-1 text-slate-700">{VOICE.qaTagline}</p>
          <Link href="/community-voice/ask" className="press mt-4 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Ask Community A Question</Link>
          <p className="mt-2 text-sm text-slate-700">{IMPACT_NOTE}</p>
          {q && <p className="mt-4 text-sm text-slate-700">Results for &ldquo;{q}&rdquo;{feed.ok ? ` (${feed.data.total})` : ""}. <Link href={feedHref({ category })} className="font-semibold text-top-bar underline">Clear search</Link></p>}
          <div className="mt-4 space-y-3">
            {feed.ok && feed.data.items.map((c) => <VoiceCardView key={c.ref} c={c} />)}
            {feed.ok && feed.data.items.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No discussions here yet. Be the first to ask.</p>}
            {!feed.ok && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">Discussions could not be loaded. Please try again shortly.</p>}
          </div>
          {feed.ok && feed.data.total > feed.data.pageSize && (
            <nav aria-label="Pages" className="mt-4 flex gap-3">
              {pageNo > 1 && <Link href={feedHref({ category, q, page: pageNo - 1 })} className={chip(false)}>Newer</Link>}
              {pageNo * feed.data.pageSize < feed.data.total && <Link href={feedHref({ category, q, page: pageNo + 1 })} className={chip(false)}>Older</Link>}
            </nav>
          )}
        </section>

        <section id="lost-found" aria-labelledby="lf" className="scroll-mt-24">
          <h2 id="lf" className={h2}>{VOICE.lostTitle}</h2>
          <p className="mt-1 text-slate-700">{VOICE.lostTagline}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="space-y-3"><h3 className="font-semibold text-navy-shell">Recent Lost</h3>{lost.ok && lost.data.items.map((c) => <VoiceCardView key={c.ref} c={c} />)}{(!lost.ok || lost.data.items.length === 0) && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-700">Nothing reported lost right now.</p>}</div>
            <div className="space-y-3"><h3 className="font-semibold text-navy-shell">Recent Found</h3>{found.ok && found.data.items.map((c) => <VoiceCardView key={c.ref} c={c} />)}{(!found.ok || found.data.items.length === 0) && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-700">Nothing reported found right now.</p>}</div>
          </div>
          <Link href="/community-voice/ask?type=LOST" className="press mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell"><Search className="h-4 w-4" aria-hidden="true" />Report Lost / Found Item</Link>
          <Link href="/community-voice/claims" className="press mt-4 ml-0 inline-flex min-h-12 items-center rounded-full border border-slate-300 px-6 font-semibold text-navy-shell hover:bg-slate-50 sm:ml-3">My Lost & Found chats</Link>
          <p className="mt-3 text-sm text-slate-700">{VOICE.lostDisclaimer}</p>
        </section>

        <section aria-labelledby="pet">
          <h2 id="pet" className={h2}>{VOICE.petitionTitle}</h2>
          <p className="mt-1 text-slate-700">{VOICE.petitionTagline}</p>
          <div className="mt-4 space-y-3">
            {pets.ok && pets.data.items.slice(0, 3).map((p) => (
              <article key={p.ref} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <h3 className="font-heading text-lg font-bold text-navy-shell"><Link href={threadPath(p)} className="inline-flex min-h-12 items-center hover:underline">CIVIC PETITION: {p.title}</Link></h3>
                <p className="text-sm text-slate-700">Postcode Scope: {p.sector}{p.daysRemaining !== null && ` | Days Remaining: ${p.daysRemaining} Days`}</p>
                <div className="mt-2"><ProgressBar p={p} /></div>
              </article>
            ))}
            {pets.ok && pets.data.items.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-slate-700">No petitions are open yet.</p>}
          </div>
          <ul role="list" className="mt-4 space-y-1 text-sm text-slate-800">{PETITION_RULES.map((r) => <li key={r.at}>{r.text}</li>)}<li className="font-semibold">Rule: Petitions must relate to community, civic, public-interest or local infrastructure matters.</li></ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/community-voice/petitions" className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-6 font-semibold text-navy-shell hover:bg-slate-50">All petitions</Link>
            <Link href="/community-voice/petitions/new" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Start Civic Petition</Link>
          </div>
        </section>

        <section aria-labelledby="champ">
          <h2 id="champ" className={h2}>{VOICE.championsTitle}</h2>
          <p className="mt-1 text-slate-700">{VOICE.championsTagline}</p>
          <ul role="list" className="mt-3 flex flex-wrap gap-2">{BADGES.map((b) => <li key={b} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-navy-shell ring-1 ring-slate-300">{b}</li>)}</ul>
          <ol className="mt-4 space-y-2">
            {champs.ok && champs.data.items.slice(0, 3).map((c) => (
              <li key={c.rank} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <Award className="h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
                <span><span className="font-semibold text-navy-shell">{c.badges[c.badges.length - 1] ?? "Contributor"}: {c.label}</span> ({c.credits.toLocaleString("en-GB")} Impact Credits / {c.hours} Vol. Hours)</span>
              </li>
            ))}
            {champs.ok && champs.data.items.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">The leaderboard fills up as members opt in and earn credits.</li>}
          </ol>
          <Link href="/community-voice/me" className="press mt-4 inline-flex min-h-12 items-center rounded-full border border-slate-300 px-6 font-semibold text-navy-shell hover:bg-slate-50">View My Personal Impact Credits & Ranking in Profile</Link>
        </section>

        <section id="guides" aria-labelledby="kb" className="scroll-mt-24">
          <h2 id="kb" className={h2}>Community Knowledge Base</h2>
          <p className="mt-1 text-slate-700">{VOICE.guidesPurpose}</p>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2">
            {converted.map((c) => <li key={c.ref}><Link href={threadPath(c)} className="card-lift flex min-h-12 items-center rounded-xl border border-slate-200 bg-white p-4 font-semibold text-navy-shell">{c.title}</Link></li>)}
            {GUIDE_TITLES.map((g) => <li key={g} className="flex min-h-12 items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-800"><HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />{g}</li>)}
          </ul>
          <p className="mt-2 text-sm text-slate-700">Guides appear here when moderators convert a top-rated discussion.</p>
        </section>

        <section aria-labelledby="ideas-h">
          <h2 id="ideas-h" className={h2}>{IDEAS.title}</h2>
          <p className="mt-1 text-slate-700">{IDEAS.purpose}</p>
          <ul role="list" className="mt-4 space-y-2">
            {ideas.ok && ideas.data.items.slice(0, 3).map((i) => <li key={i.ref}><Link href={threadPath(i)} className="card-lift flex min-h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-navy-shell"><span>{i.title}</span><span className="shrink-0 text-sm font-normal text-slate-700">Support ({i.support.toLocaleString("en-GB")})</span></Link></li>)}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/community-voice/ideas" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">{IDEAS.suggest}</Link>
            <Link href="/community-voice/feed" className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-6 font-semibold text-navy-shell hover:bg-slate-50">{FEED.title}</Link>
          </div>
        </section>

        <section aria-labelledby="eco">
          <h2 id="eco" className={h2}>{VOICE.ecosystemTitle}</h2>
          <p className="mt-1 text-slate-700">{VOICE.ecosystemLine}</p>
          <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <li key={m.code}>{m.external ? <a href={m.href} className="card-lift flex min-h-12 items-center rounded-xl border border-slate-200 bg-white p-3 font-semibold text-navy-shell">{m.name}</a> : <Link href={m.href} className={`card-lift flex min-h-12 items-center rounded-xl border bg-white p-3 font-semibold text-navy-shell ${m.code === "MOD-007-VOICE" ? "border-top-bar" : "border-slate-200"}`}>{m.name}{m.code === "MOD-007-VOICE" && " [ACTIVE]"}</Link>}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className={h2}>Frequently Asked Questions</h2>
          <div className="mt-3 space-y-2">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-xl border border-slate-200 bg-white">
                <summary className="flex min-h-12 cursor-pointer items-center px-4 font-semibold text-navy-shell">{f.q}</summary>
                <p className="px-4 pb-4 text-slate-800">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
