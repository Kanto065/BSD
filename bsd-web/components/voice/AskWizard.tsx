"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import SpeechButton from "@/components/voice/SpeechButton";
import VoiceGate from "@/components/voice/VoiceGate";
import { ANON_NOTE, CATEGORIES, LOST_FOUND, TYPE_LABEL, categoryLabel } from "@/lib/voice-api";

// Section 5A: the multi step ask wizard. Type, category and area, details with the anonymous toggle, then a review.

const TYPES = ["QUESTION", "HELP", "LOST", "FOUND", "IDEA"] as const;
const STEPS = ["Type", "Category", "Details", "Review"] as const;
const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-top-bar";
const btn = "press min-h-12 rounded-full px-6 text-base font-semibold";

export default function AskWizard({ apiBase, initialType = "QUESTION", initialKind }: { apiBase: string; initialType?: string; initialKind?: string }) {
  return (
    <VoiceGate apiBase={apiBase} title="Sign in to ask the community">
      {(member) => <Wizard apiBase={apiBase} area={member.postcode.split(" ")[0]!.toUpperCase()} initialType={initialType} initialKind={initialKind} />}
    </VoiceGate>
  );
}

function Wizard({ apiBase, area, initialType, initialKind }: { apiBase: string; area: string; initialType: string; initialKind?: string }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<string>(TYPES.includes(initialType as never) ? initialType : "QUESTION");
  const [category, setCategory] = useState("");
  const [sector, setSector] = useState(area);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [helpKind, setHelpKind] = useState(initialKind === "OFFER" ? "OFFER" : "REQUEST");
  const [question, setQuestion] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<{ ref: number; refLabel: string; held: boolean } | null>(null);

  const canNext = step === 0 ? !!type : step === 1 ? !!category && /^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(sector.trim()) : step === 2 ? title.trim().length >= 10 && body.trim().length >= 10 && (type !== "FOUND" || (question.trim().length >= 5 && secret.trim().length >= 1)) : true;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const r = await apiCall<{ ref: number; refLabel: string; held: boolean }>(apiBase, "voice/posts", { body: { type, category, sector: sector.trim(), title, body, anonymous, ...(type === "HELP" ? { helpKind } : {}), ...(type === "FOUND" ? { challengeQuestion: question, challengeAnswer: secret } : {}) } });
      setDone(r);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(500, "Something went wrong. Please try again.", {}));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section aria-live="polite" className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
        <h2 className="font-heading text-xl font-bold text-navy-shell">{done.held ? "Thank you. A moderator will check it first." : "Your post is live."}</h2>
        <p className="mt-2 text-slate-700">Reference {done.refLabel}. {done.held ? "Posts appear once a moderator has approved them. You can follow its status in My Voice." : "Neighbours can answer it now."}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {!done.held && <Link href={`/community-voice/q/${done.ref}`} className={`${btn} inline-flex items-center bg-top-bar text-white hover:bg-navy-shell`}>Open my post</Link>}
          <Link href="/community-voice/me" className={`${btn} inline-flex items-center border border-slate-300 text-navy-shell hover:bg-slate-50`}>My Voice</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <ol className="flex flex-wrap gap-2 text-sm" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={`rounded-full px-3 py-1 font-semibold ${i === step ? "bg-top-bar text-white" : i < step ? "bg-teal-50 text-teal-900" : "bg-slate-100 text-slate-700"}`}>{i + 1}. {s}</li>
        ))}
      </ol>

      <div className="mt-5 space-y-4">
        {step === 0 && (
          <fieldset>
            <legend className="font-heading text-lg font-bold text-navy-shell">What would you like to do?</legend>
            <div className="mt-3 grid gap-2">
              {TYPES.map((t) => (
                <label key={t} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${type === t ? "border-top-bar bg-sky-50" : "border-slate-300"}`}>
                  <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="h-5 w-5" />
                  <span className="font-semibold text-navy-shell">{t === "QUESTION" ? "Ask a community question" : t === "HELP" ? "Ask for small help or advice" : t === "LOST" ? "Report a lost item" : t === "FOUND" ? "Report a found item" : "Suggest a community idea"}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {step === 1 && (
          <>
            <fieldset>
              <legend className="font-heading text-lg font-bold text-navy-shell">Choose a category</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button key={c.key} type="button" aria-pressed={category === c.key} onClick={() => setCategory(c.key)} className={`press min-h-12 rounded-full px-4 text-sm font-semibold ${category === c.key ? "bg-top-bar text-white" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"}`}>{c.label}</button>
                ))}
              </div>
            </fieldset>
            <label className="block text-sm font-semibold text-slate-800">Postcode area
              <input className={field} value={sector} onChange={(e) => setSector(e.target.value.toUpperCase())} maxLength={5} placeholder="SA1" inputMode="text" autoCapitalize="characters" />
              <span className="mt-1 block text-sm font-normal text-slate-700">Only the area, for example SA1. Never your full postcode.</span>
            </label>
          </>
        )}

        {step === 2 && (
          <>
            <label className="block text-sm font-semibold text-slate-800">Title
              <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder={type === "QUESTION" ? "Your question in one line" : "A short title"} />
            </label>
            <label className="block text-sm font-semibold text-slate-800">Details
              <textarea className={`${field} min-h-36`} rows={6} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
            </label>
            {type === "HELP" && (
              <fieldset>
                <legend className="text-sm font-semibold text-slate-800">Are you offering or asking?</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {([["OFFER", "Offer Help"], ["REQUEST", "Request Small Advice / Help"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={helpKind === k} onClick={() => setHelpKind(k)} className={`press min-h-12 rounded-xl px-3 text-sm font-semibold ${helpKind === k ? "bg-top-bar text-white" : "ring-1 ring-slate-300"}`}>{l}</button>)}
                </div>
              </fieldset>
            )}
            {type === "FOUND" && (
              <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-300">
                <p className="text-sm text-amber-950">{LOST_FOUND.secretHelp}</p>
                <label className="mt-2 block text-sm font-semibold text-slate-800">Secret question
                  <input className={field} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={120} placeholder="What color is the inner lining?" />
                </label>
                <label className="mt-2 block text-sm font-semibold text-slate-800">Answer (only you see it)
                  <input className={field} value={secret} onChange={(e) => setSecret(e.target.value)} maxLength={60} />
                </label>
              </div>
            )}
            <SpeechButton label="Speak Question" onText={(t) => setBody((b) => (b ? `${b} ${t}` : t))} />
            <fieldset>
              <legend className="sr-only">Who can see your name</legend>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" aria-pressed={anonymous} onClick={() => setAnonymous(true)} className={`press min-h-12 rounded-xl px-3 text-sm font-semibold ${anonymous ? "bg-top-bar text-white" : "ring-1 ring-slate-300"}`}>Post Anonymously</button>
                <button type="button" aria-pressed={!anonymous} onClick={() => setAnonymous(false)} className={`press min-h-12 rounded-xl px-3 text-sm font-semibold ${!anonymous ? "bg-top-bar text-white" : "ring-1 ring-slate-300"}`}>Public Profile</button>
              </div>
              {anonymous && <p className="mt-2 text-sm text-slate-700">{ANON_NOTE}</p>}
            </fieldset>
            <p className="text-sm text-slate-700">{type === "LOST" || type === "FOUND" ? LOST_FOUND.masking : "Please do not share phone numbers, addresses or document numbers in the text."}</p>
          </>
        )}

        {step === 3 && (
          <dl className="space-y-2 text-sm">
            <div><dt className="font-semibold text-slate-700">Type</dt><dd>{TYPE_LABEL[type]}</dd></div>
            <div><dt className="font-semibold text-slate-700">Category and area</dt><dd>{categoryLabel(category)} in {sector}</dd></div>
            <div><dt className="font-semibold text-slate-700">Posted as</dt><dd>{anonymous ? "Anonymous" : "Your name"}</dd></div>
            <div><dt className="font-semibold text-slate-700">Title</dt><dd className="font-semibold text-navy-shell">{title}</dd></div>
            <div><dt className="font-semibold text-slate-700">Details</dt><dd className="whitespace-pre-line">{body}</dd></div>
          </dl>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error.message} {Object.values(error.fieldErrors).join(" ")}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className={`${btn} border border-slate-300 text-navy-shell hover:bg-slate-50`}>Back</button>}
          {step < 3 ? (
            <button type="button" disabled={!canNext} onClick={() => setStep(step + 1)} className={`${btn} bg-top-bar text-white hover:bg-navy-shell disabled:opacity-50`}>Next</button>
          ) : (
            <button type="button" disabled={busy} onClick={submit} className={`${btn} bg-top-bar text-white hover:bg-navy-shell disabled:opacity-60`}>{busy ? "Posting..." : "Post to the community"}</button>
          )}
        </div>
      </div>
    </section>
  );
}
