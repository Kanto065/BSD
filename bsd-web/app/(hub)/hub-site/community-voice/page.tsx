import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { tile } from "@/components/care/ui";
import HeroScene from "@/components/hub/HeroScene";
import { A, Block, Faq, btnGhostDark, btnLight, btnOutline, btnPrimary } from "@/components/hub/ui";
import { SignPanel } from "@/components/voice/PetitionBits";
import StoryRow from "@/components/voice/StoryRow";
import VoiceCardView from "@/components/voice/VoiceCardView";
import VoiceSearch from "@/components/voice/VoiceSearch";
import { apiGet, publicApiBase } from "@/lib/api";
import { MODULES } from "@/lib/hub";
import { SITES } from "@/lib/site";
import {
  ALERT_ICON, CATEGORIES, FAQ, FEED, IDEAS, IMPACT_NOTE, STORIES, VOICE, areaLabel, feedArea, feedHref, guideLinks, threadPath, voiceChampions, voiceFeed, voiceIdeas, voicePetitions, voicePosts, voicePulse,
  type Story,
} from "@/lib/voice-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Community Voice & Q&A | BayConnect" };

type Props = { searchParams: Promise<{ category?: string; q?: string; page?: string; area?: string }> };

const chip = (on: boolean) => `press inline-flex min-h-12 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"}`;

export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
  const category = CATEGORIES.some((c) => c.key === sp.category) ? sp.category : undefined;
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const pageNo = Math.max(1, Number(sp.page) || 1);
  const area = feedArea(sp.area);
  const apiBase = publicApiBase();
  const [pulse, feed, lost, found, pets, champs, guides, ideas, local, stories, portalGuides] = await Promise.all([
    voicePulse(),
    voicePosts({ category, q, page: String(pageNo), limit: "10" }),
    voicePosts({ type: "LOST", limit: "2" }),
    voicePosts({ type: "FOUND", limit: "2" }),
    voicePetitions(),
    voiceChampions(),
    voicePosts({ guides: "true", limit: "6" }),
    voiceIdeas(),
    voiceFeed(area),
    apiGet<{ items: Story[] }>("/events/voices"),
    apiGet<{ items: { slug: string; title: string }[] }>("/portal/guides"),
  ]);
  const discussions = feed.ok ? feed.data.items : [];
  const linked = new Set(discussions.map(threadPath));
  const recentLost = lost.ok ? lost.data.items.filter((c) => !linked.has(threadPath(c))) : [];
  const recentFound = found.ok ? found.data.items.filter((c) => !linked.has(threadPath(c))) : [];
  const converted = guides.ok ? guides.data.items.filter((c) => !linked.has(threadPath(c))) : [];
  const recentIdeas = ideas.ok ? ideas.data.items.filter((c) => !linked.has(threadPath(c))).slice(0, 3) : [];
  const petitions = pets.ok ? [
    ...new Map([...pets.data.spotlight, ...pets.data.items].map((p) => [threadPath(p), p])).values(),
  ].filter((p) => !linked.has(threadPath(p))).slice(0, 3) : [];
  const leaders = champs.ok ? champs.data.items.slice(0, 3) : [];
  const pulseItems = pulse.ok ? [
    ["Active Discussions", pulse.data.discussions], ["Questions Answered", pulse.data.answered], ["Student Questions Solved", pulse.data.studentSolved],
    ["Housing Queries Solved", pulse.data.housingSolved], ["Jobs Questions Solved", pulse.data.jobsSolved], ["Active Community Contributors", pulse.data.contributors],
  ] as const : [];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell text-white">
        <HeroScene mod="voice" />
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[26ch] font-heading text-3xl font-bold tracking-tight motion-safe:animate-rise sm:text-5xl">{VOICE.h1}</h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <A href="/community-voice/ask" className={btnLight}>Ask a Question</A>
            <A href="#qa" className={btnGhostDark}>Browse Discussions</A>
          </div>
        </div>
      </section>

      <Block id="qa" title={VOICE.qaTitle}>
        <VoiceSearch initial={q ?? ""} category={category ?? ""} />
        <h3 className="mt-5 font-semibold text-navy-shell">{VOICE.helpHeading}</h3>
        <ul role="list" className="mt-3 flex gap-2 overflow-x-auto px-1 pb-2 pt-1">
          <li><A href={feedHref({ q })} className={chip(!category)}>All</A></li>
          {CATEGORIES.map((c) => <li key={c.key}><A href={feedHref({ category: c.key, q })} className={chip(category === c.key)}>{c.label}</A></li>)}
        </ul>
        {q && (
          <p className="mt-2 text-sm text-slate-700">
            Results for &ldquo;{q}&rdquo;{feed.ok ? ` (${feed.data.total})` : ""}.{" "}
            <A href={feedHref({ category })} className="press inline-flex min-h-12 items-center font-semibold text-top-bar underline">Clear search</A>
          </p>
        )}
        {discussions.length > 0 && (
          <ul role="list" className="mt-4 space-y-3">
            {discussions.map((c) => <li key={c.ref}><VoiceCardView c={c} /></li>)}
          </ul>
        )}
        {!feed.ok && <p className="mt-4 text-slate-700">Discussions could not be loaded. Please try again shortly.</p>}
        {feed.ok && feed.data.total > feed.data.pageSize && (
          <nav aria-label="Pages" className="mt-4 flex gap-3">
            {pageNo > 1 && <A href={feedHref({ category, q, page: pageNo - 1 })} className={chip(false)}>Newer</A>}
            {pageNo * feed.data.pageSize < feed.data.total && <A href={feedHref({ category, q, page: pageNo + 1 })} className={chip(false)}>Older</A>}
          </nav>
        )}
      </Block>

      <Block id="lost-found" title={VOICE.lostTitle} tint>
        <div className="flex flex-wrap gap-3">
          <A href="/community-voice/ask?type=LOST" className={btnPrimary}>Report Lost / Found Item</A>
          <A href="/community-voice/claims" className={btnOutline}>View My Lost & Found Chats</A>
        </div>
        {([["Recent Lost", recentLost], ["Recent Found", recentFound]] as const).map(([title, items]) => items.length > 0 && (
          <div key={title} className="mt-4">
            <h3 className="font-semibold text-navy-shell">{title}</h3>
            <ul role="list" className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {items.map((c) => <li key={c.ref}><VoiceRow href={threadPath(c)} title={c.title} /></li>)}
            </ul>
          </div>
        ))}
        <p className="mt-3 text-sm text-slate-700">{VOICE.lostDisclaimer}</p>
      </Block>

      <Block id="pet" title={VOICE.petitionTitle}>
        <div className="flex flex-wrap gap-3">
          <A href="/community-voice/petitions/new" className={btnPrimary}>Start Civic Petition</A>
          <A href="/community-voice/petitions" className={btnOutline}>Browse Petitions</A>
        </div>
        {petitions.length > 0 && (
          <ul role="list" className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {petitions.map((p) => (
              <li key={p.ref} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="font-heading text-lg font-bold text-navy-shell"><A href={threadPath(p)} className="inline-flex min-h-12 items-center hover:underline">{p.title}</A></h3>
                <p className="mb-2 text-sm text-slate-700">Postcode Scope: {p.sector}{p.daysRemaining !== null && ` | Days Remaining: ${p.daysRemaining} Days`}</p>
                <SignPanel apiBase={apiBase} petition={p} origin={SITES.hub.origin} compact />
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block id="guides" title="Community Knowledge Base" tint>
          <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {guideLinks(portalGuides.ok ? portalGuides.data.items : []).map((g) => <li key={g.title}><VoiceRow href={g.href} title={g.title} /></li>)}
            {converted.map((c) => <li key={c.ref}><VoiceRow href={threadPath(c)} title={c.title} /></li>)}
          </ul>
      </Block>

      <Block id="feed" title={FEED.title} sub={FEED.tagline}>
        <ul role="list" className="flex gap-2 overflow-x-auto px-1 pb-2 pt-1">
          <li><A href="/community-voice#feed" className={chip(!area)}>All areas</A></li>
          {FEED.areas.map((a) => <li key={a}><A href={`/community-voice?area=${a}#feed`} className={chip(area === a)}>{areaLabel(a)}</A></li>)}
        </ul>
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-navy-shell">{FEED.alerts}</h3>
            <ul role="list" className="mt-2 space-y-2">
              {local.ok && local.data.alerts.slice(0, 4).map((a) => <li key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-800"><span className="font-semibold text-navy-shell">{ALERT_ICON[a.kind]}</span> ({a.sector}): {a.text}</li>)}
              {local.ok && local.data.alerts.length === 0 && <li className="text-slate-700">No local alerts right now.</li>}
              {!local.ok && <li className="text-slate-700">Alerts could not be loaded. Please try again shortly.</li>}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-navy-shell">{FEED.exchange}</h3>
            <ul role="list" className="mt-2 space-y-2">
              {local.ok && local.data.help.slice(0, 4).map((h) => <li key={h.ref}><VoiceRow href={threadPath(h)} title={h.title} line={`${h.helpKind === "OFFER" ? "Offering help" : "Looking for advice or help"} (${h.sector})`} /></li>)}
              {local.ok && local.data.help.length === 0 && <li className="text-slate-700">No help posts in this area yet.</li>}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <A href="/community-voice/ask?type=HELP&kind=OFFER" className={btnPrimary}>Offer Help</A>
              <A href="/community-voice/ask?type=HELP&kind=REQUEST" className={btnOutline}>Request Small Advice / Help</A>
            </div>
          </div>
        </div>
        <A href={`/community-voice/feed${area ? `?sector=${area}` : ""}`} className="press mt-4 inline-flex min-h-12 items-center font-semibold text-top-bar underline">See the full feed</A>
      </Block>

      <Block id="stories" title={STORIES.title} sub={STORIES.tagline} tint>
        <StoryRow items={stories.ok ? stories.data.items : []} />
        <A href="/events/heritage#share" className={`${btnOutline} mt-4`}>Share Your Story</A>
      </Block>

      <Block id="ideas" title={IDEAS.title}>
        <div className="flex flex-wrap gap-3">
          <A href="/community-voice/ideas" className={btnPrimary}>{IDEAS.suggest}</A>
        </div>
        {recentIdeas.length > 0 && (
          <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-3">
            {recentIdeas.map((i) => <li key={i.ref} className="min-w-0"><VoiceRow href={threadPath(i)} title={i.title} line={`Support (${i.support.toLocaleString("en-GB")})`} /></li>)}
          </ul>
        )}
      </Block>

      {pulseItems.some(([, value]) => value > 0) && (
        <Block id="pulse" title="Community Pulse" tint>
          <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pulseItems.map(([label, value]) => (
              <li key={label}>
                <span className="block font-heading text-2xl font-bold text-navy-shell">{value.toLocaleString("en-GB")}</span>
                <span className="text-sm text-slate-600">{label}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      <Block id="champ" title={VOICE.championsTitle}>
        <A href="/community-voice/me" className={btnOutline}>View My Impact Credits</A>
        {leaders.length > 0 && (
          <ol role="list" className="mt-4 flex flex-wrap gap-2">
            {leaders.map((c) => (
              <li key={c.rank} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-navy-shell">
                {c.label} · {c.credits.toLocaleString("en-GB")} Impact Credits
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-sm text-slate-700">{IMPACT_NOTE}</p>
      </Block>

      <Block id="faq" title="Frequently Asked Questions" tint><Faq items={FAQ} /></Block>

      <Block id="eco" title={VOICE.ecosystemTitle}>
        <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.filter((m) => m.code !== "MOD-007-VOICE").map((m) => (
            <li key={m.code}><VoiceRow href={m.href} title={m.name} /></li>
          ))}
        </ul>
      </Block>
    </main>
  );
}

function VoiceRow({ href, title, line }: { href: string; title: string; line?: string }) {
  return (
    <A href={href} className={`${tile} hover:border-impact-teal`}>
      <span className="min-w-0">
        <span className="block break-words font-semibold text-navy-shell">{title}</span>
        {line && <span className="block truncate text-sm text-slate-600">{line}</span>}
      </span>
      <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
    </A>
  );
}
