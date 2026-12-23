import Link from "next/link";
import { Award, BadgeCheck, Eye, Lock, MessageSquare, Reply, ThumbsUp, ShieldCheck, Timer } from "lucide-react";
import TimeAgo from "@/components/TimeAgo";
import SaveThread from "@/components/voice/SaveThread";
import { publicApiBase } from "@/lib/api";
import { TYPE_LABEL, categoryLabel, threadPath, type VoiceCard } from "@/lib/voice-api";

// The Q&A card of Section 5: author, category, answer count, the question, the pinned verified answer and the banners.

const act = "press inline-flex min-h-12 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-top-bar hover:bg-slate-100";

export default function VoiceCardView({ c }: { c: VoiceCard }) {
  return (
    <article className="card-lift rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-700">
        {c.author ? (
          <>
            <span className="font-semibold text-navy-shell">{c.author.name} ({c.author.sector})</span>
            {c.author.trusted && <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-900 ring-1 ring-teal-200">Trusted Contributor</span>}
            {c.author.student && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-900 ring-1 ring-sky-200">Student</span>}
            {c.author.badges?.map((b) => <span key={b} className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-950 ring-1 ring-amber-300">{b}</span>)}
          </>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold text-navy-shell"><Lock className="h-3.5 w-3.5" aria-hidden="true" />Anonymous Post ({c.sector})</span>
        )}
        <span aria-hidden="true">•</span>
        <span><TimeAgo iso={c.createdAt} /></span>
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-slate-700">
        <span>Category: {categoryLabel(c.category)}</span>
        {c.type !== "QUESTION" && <span className="font-semibold">{TYPE_LABEL[c.type]}</span>}
        <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />{c.answerCount} {c.answerCount === 1 ? "Answer" : "Answers"}</span>
        {c.views !== undefined && <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" aria-hidden="true" />{c.views.toLocaleString("en-GB")} {c.views === 1 ? "View" : "Views"}</span>}
        {c.status === "RESOLVED" && <span className="inline-flex items-center gap-1 font-semibold text-green-800"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />Resolved</span>}
      </p>
      <h3 className="mt-2 font-heading text-lg font-bold leading-snug text-navy-shell">
        <Link href={threadPath(c)} className="inline-flex min-h-12 items-center hover:underline focus-visible:outline-top-bar">{c.title}</Link>
      </h3>
      {c.topAnswer && (
        <div className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-800">
          {c.topAnswer.verified && <p className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-green-800"><ShieldCheck className="h-4 w-4" aria-hidden="true" />VERIFIED BY: TRUSTED CONTRIBUTOR</p>}
          <p>{c.topAnswer.body}</p>
        </div>
      )}
      {c.banners.map((b) => (
        <p key={b.key} className="mt-2">
          <Link href={b.href} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-amber-50 px-3 text-sm font-semibold text-amber-950 ring-1 ring-amber-300 hover:bg-amber-100 focus-visible:outline-top-bar">
            {b.key === "housing" ? <ShieldCheck className="h-4 w-4" aria-hidden="true" /> : <Timer className="h-4 w-4" aria-hidden="true" />}
            {b.text}
          </Link>
        </p>
      ))}
      {c.type !== "PETITION" && (
        <div className="mt-2 flex flex-wrap gap-x-1">
          <Link href={`${threadPath(c)}#reply`} className={act}><Reply className="h-4 w-4" aria-hidden="true" />Reply</Link>
          <Link href={`${threadPath(c)}#answers`} className={act}><ThumbsUp className="h-4 w-4" aria-hidden="true" />Helpful</Link>
          {(c.type === "QUESTION" || c.type === "HELP") && <Link href={`${threadPath(c)}#answers`} className={act}><Award className="h-4 w-4" aria-hidden="true" />{c.solved ? "See Best Solution" : "Best Solution"}</Link>}
          <SaveThread apiBase={publicApiBase()} refNo={c.ref} className={act} />
        </div>
      )}
    </article>
  );
}
