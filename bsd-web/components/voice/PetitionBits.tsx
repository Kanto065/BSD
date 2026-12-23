"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PenLine } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import VoiceGate from "@/components/voice/VoiceGate";
import { PETITION_SCOPE_RULE, milestoneState, progressLine, whatsappShareLink, type Petition } from "@/lib/voice-api";

// Section 7: the progress bar, the sign button and the start-a-petition form.

export function ProgressBar({ p }: { p: Pick<Petition, "count" | "next" | "progress" | "remaining"> }) {
  const line = progressLine(p);
  return (
    <div>
      <p className="text-sm font-semibold text-navy-shell">Signature Progress: {line.bar}</p>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.progress} aria-label="Progress to the next milestone" className="mt-1 h-3 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-impact-teal" style={{ width: `${p.progress}%` }} />
      </div>
      <p className="mt-1 text-sm text-slate-700">Action Threshold: {line.need}</p>
    </div>
  );
}

/** `compact` is the hub card: no sign in form there, a visitor is sent to the petition page instead. */
export function SignPanel({ apiBase, petition, origin, compact = false }: { apiBase: string; petition: Petition; origin: string; compact?: boolean }) {
  const router = useRouter();
  const [count, setCount] = useState(petition.count);
  const [signed, setSigned] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sign() {
    setBusy(true);
    setError("");
    try {
      const r = await apiCall<{ count: number }>(apiBase, `voice/petitions/${petition.ref}/sign`, { method: "POST" });
      setCount(r.count);
      setSigned(true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && /already/.test(e.message)) setSigned(true);
      if (compact && e instanceof ApiError && (e.status === 401 || e.status === 403)) return router.push(`/community-voice/petitions/${petition.ref}`);
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const link = `${origin}/community-voice/petitions/${petition.ref}`;
  const signButton = (
    <button type="button" disabled={busy || signed === true} onClick={sign} className="press inline-flex min-h-12 items-center gap-2 rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-60">
      <PenLine className="h-4 w-4" aria-hidden="true" />{signed ? "You have signed" : busy ? "Signing..." : "Sign Petition with 1-Tap"}
    </button>
  );
  return (
    <div className="space-y-3">
      <ProgressBar p={milestoneState(count)} />
      {petition.closed ? (
        <p className="rounded-xl bg-slate-100 p-3 text-sm font-medium text-slate-800">This petition is closed to new signatures.</p>
      ) : compact ? signButton : (
        <VoiceGate apiBase={apiBase} title="Sign in to sign this petition">
          {() => (
            <div>
              {signButton}
              <p className="mt-1 text-sm text-slate-700">Your postcode area comes from your account. One signature per member.</p>
            </div>
          )}
        </VoiceGate>
      )}
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      <a href={whatsappShareLink(link, petition.ref)} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-navy-shell hover:bg-slate-50">Share Petition</a>
    </div>
  );
}

export function PetitionForm({ apiBase }: { apiBase: string }) {
  return (
    <VoiceGate apiBase={apiBase} title="Sign in to start a petition">
      {(m) => <Form apiBase={apiBase} area={m.postcode.split(" ")[0]!.toUpperCase()} />}
    </VoiceGate>
  );
}

function Form({ apiBase, area }: { apiBase: string; area: string }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sector, setSector] = useState(area);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base focus-visible:outline-top-bar";

  async function send() {
    setBusy(true);
    setError("");
    try {
      const r = await apiCall<{ refLabel: string }>(apiBase, "voice/petitions", { body: { title, body, sector, scopeAck: ack } });
      setDone(r.refLabel);
    } catch (e) {
      setError(e instanceof ApiError ? `${e.message} ${Object.values(e.fieldErrors).join(" ")}` : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section aria-live="polite" className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
        <h2 className="font-heading text-xl font-bold text-navy-shell">Thank you. A moderator will review your petition first.</h2>
        <p className="mt-2 text-slate-700">Reference {done}. It becomes public and opens for signatures once it is approved.</p>
        <Link href="/community-voice/me" className="press mt-4 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">My Voice</Link>
      </section>
    );
  }
  return (
    <section className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <p className="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-950 ring-1 ring-amber-300">{PETITION_SCOPE_RULE}</p>
      <label className="block text-sm font-semibold text-slate-800">Petition title<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} /></label>
      <label className="block text-sm font-semibold text-slate-800">What needs to change and why<textarea className={`${field} min-h-40`} rows={7} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} /></label>
      <label className="block text-sm font-semibold text-slate-800">Postcode area<input className={field} value={sector} onChange={(e) => setSector(e.target.value.toUpperCase())} maxLength={5} /></label>
      <label className="flex min-h-12 items-start gap-3 text-sm text-slate-800">
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1 h-5 w-5" />
        <span>My petition relates to a community, civic, public-interest or local infrastructure matter.</span>
      </label>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      <button type="button" disabled={busy || !ack || title.trim().length < 10 || body.trim().length < 30} onClick={send} className="press min-h-12 rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell disabled:opacity-50">{busy ? "Sending..." : "Submit for review"}</button>
    </section>
  );
}
