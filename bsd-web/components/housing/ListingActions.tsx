"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, CalendarCheck, Flag, MessageCircle, Send, ShieldAlert, UserCheck } from "lucide-react";
import HubGate from "@/components/housing/HubGate";
import { ApiError } from "@/lib/admin-session";
import { memberCall } from "@/lib/member-api";
import { sessionView } from "@/lib/member-session";
import {
  ANTI_SCAM_BANNER, CONTACT_WAIT_SECONDS, REPORT_REASONS, commercialContactStart, reportHousing, requestContactStart, saveHousing, savedHousing,
  sendHousingMessage, whatsappUrl,
} from "@/lib/housing-api";

// Actions on a listing. SECURE listings show only Send Secure Message and Request Contact Details: the phone number
// and WhatsApp never reach the browser until the owner approves a request and the 10 second warning has run.

const btn = "press touch-manipulation select-none inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold disabled:opacity-60";
const solid = `${btn} bg-top-bar text-white hover:bg-navy-shell`;
const outline = `${btn} border border-slate-300 bg-white text-navy-shell hover:border-top-bar`;
const box = "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

export function AntiScamBanner() {
  return (
    <p role="note" className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 ring-1 ring-amber-300">
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />{ANTI_SCAM_BANNER}
    </p>
  );
}

/** `viewing` is a normal secure message that starts with a request to see the place. */
type Panel = "message" | "viewing" | "request" | "report" | "save" | null;

export default function ListingActions({ apiBase, id, slug, mode, status, start = null }: { start?: "message" | "viewing" | null; apiBase: string; id: string; slug: string; mode: "SECURE" | "COMMERCIAL"; status: string }) {
  const [panel, setPanel] = useState<Panel>(status === "ACTIVE" ? start : null);
  const [signedIn, setSignedIn] = useState(false);
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    memberCall(apiBase, "me")
      .then(async (r) => {
        if (sessionView(r.user ?? null, "hub") !== "in") return;
        setSignedIn(true);
        setSaved((await savedHousing(apiBase)).items.some((i) => i.id === id));
      })
      .catch(() => undefined);
  }, [apiBase, id]);

  async function toggleSave(current = saved) {
    try {
      await saveHousing(apiBase, id, !current);
      setSaved(!current);
      setNote(!current ? "Saved." : "Removed from your saved listings.");
    } catch {
      setNote("Could not update your saved listings. Please try again.");
    }
  }
  const open = (p: Exclude<Panel, null>) => setPanel(panel === p ? null : p);
  const live = status === "ACTIVE";

  return (
    <div className="space-y-3">
      <AntiScamBanner />
      <div className="flex flex-wrap gap-3">
        {live && (
          <>
            <button type="button" onClick={() => open("message")} aria-expanded={panel === "message"} className={solid}><Send className="h-5 w-5" aria-hidden="true" />Send Secure In-App Message</button>
            <button type="button" onClick={() => open("viewing")} aria-expanded={panel === "viewing"} className={outline}><CalendarCheck className="h-5 w-5" aria-hidden="true" />Schedule Viewing</button>
            {mode === "SECURE" && (
              <button type="button" onClick={() => open("request")} aria-expanded={panel === "request"} className={outline}><UserCheck className="h-5 w-5" aria-hidden="true" />Request Contact Details</button>
            )}
          </>
        )}
        <button type="button" onClick={() => (signedIn ? void toggleSave() : open("save"))} aria-pressed={signedIn ? saved : undefined} className={outline}>
          <Bookmark className="h-5 w-5" fill={saved ? "currentColor" : "none"} aria-hidden="true" />{saved ? "Saved" : "Save"}
        </button>
        <button type="button" onClick={() => open("report")} aria-expanded={panel === "report"} className={outline}><Flag className="h-5 w-5" aria-hidden="true" />Report</button>
      </div>
      {mode === "COMMERCIAL" && live && <CommercialContact apiBase={apiBase} slug={slug} />}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-slate-700">{note}</p>
      {panel && (
        <HubGate apiBase={apiBase} title={panel === "report" ? "Sign in to report this listing" : panel === "save" ? "Sign in to save this listing" : "Sign in to contact the host"}>
          {() =>
            panel === "save" ? <Once run={() => { setSignedIn(true); setPanel(null); void toggleSave(false); }} />
            : panel === "report" ? <ReportPanel apiBase={apiBase} id={id} onDone={() => setPanel(null)} />
            : <MessagePanel key={panel} viewing={panel === "viewing"} apiBase={apiBase} id={id} kind={panel === "request" ? "CONTACT_REQUEST" : "MESSAGE"} onDone={() => setPanel(null)} />
          }
        </HubGate>
      )}
    </div>
  );
}

function Once({ run }: { run: () => void }) {
  useEffect(run, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <p role="status" className="text-sm text-slate-700">Saving...</p>;
}

function MessagePanel({ apiBase, id, kind, onDone, viewing = false }: { viewing?: boolean; apiBase: string; id: string; kind: "MESSAGE" | "CONTACT_REQUEST"; onDone: () => void }) {
  const [text, setText] = useState(kind === "CONTACT_REQUEST" ? "Hello, may I have your contact details so we can arrange a viewing?" : viewing ? "Hello, I would like to view this place, in person or by live video call. Which days and times suit you?" : "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await sendHousingMessage(apiBase, id, kind, text);
      setMsg({ ok: true, text: kind === "CONTACT_REQUEST" ? "Request sent. The host decides whether to share contact details. Check My Housing for the answer." : "Message sent. The host replies in My Housing." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError ? err.fieldErrors.body ?? err.message : "Could not send. Please try again." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className={`${box} space-y-3`}>
      <AntiScamBanner />
      {!msg?.ok && (
        <>
          <label htmlFor="hmsg" className="block text-sm font-semibold text-navy-shell">{kind === "CONTACT_REQUEST" ? "Your request" : "Your message"}</label>
          <textarea id="hmsg" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base" />
          <button type="submit" disabled={busy} className={solid}>{busy ? "Sending..." : kind === "CONTACT_REQUEST" ? "Request Contact Details" : "Send Secure Message"}</button>
        </>
      )}
      {msg?.ok && <button type="button" onClick={onDone} className={outline}>Close</button>}
      <p role="status" aria-live="polite" className={`min-h-5 text-sm ${msg?.ok === false ? "text-red-700" : "text-slate-800"}`}>{msg?.text}</p>
    </form>
  );
}

function ReportPanel({ apiBase, id, onDone }: { apiBase: string; id: string; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setMsg({ ok: false, text: "Choose a reason." });
    setBusy(true);
    try {
      const r = await reportHousing(apiBase, id, reason, note);
      setMsg({ ok: true, text: r.already ? "You have already reported this listing. Our team will review it." : "Thank you. Our team will review this listing." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError && err.status === 400 ? "You cannot report your own listing." : "Could not send your report. Please try again." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className={`${box} space-y-3`}>
      {!msg?.ok && (
        <>
          <label htmlFor="hrr" className="block text-sm font-semibold text-navy-shell">Reason</label>
          <select id="hrr" value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base">
            <option value="">Choose a reason</option>
            {REPORT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <label htmlFor="hrn" className="block text-sm font-semibold text-navy-shell">Details (optional)</label>
          <textarea id="hrn" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base" />
          <button type="submit" disabled={busy} className={solid}>{busy ? "Sending..." : "Send report"}</button>
        </>
      )}
      {msg?.ok && <button type="button" onClick={onDone} className={outline}>Close</button>}
      <p role="status" aria-live="polite" className={`min-h-5 text-sm ${msg?.ok === false ? "text-red-700" : "text-slate-800"}`}>{msg?.text}</p>
    </form>
  );
}

/** The 10 second warning screen. `start(token)` is called once for the token and again after the wait for the details. */
export function WaitingContact({ start, label }: { start: (token?: string) => ReturnType<typeof commercialContactStart>; label: string }) {
  const [phase, setPhase] = useState<"idle" | "wait" | "ready" | "error">("idle");
  const [left, setLeft] = useState(CONTACT_WAIT_SECONDS);
  const [data, setData] = useState<{ whatsapp?: string; phone?: string; draft?: string } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  async function go() {
    setPhase("wait");
    setLeft(CONTACT_WAIT_SECONDS);
    try {
      const first = await start();
      let n = first.retryAfterSeconds ?? CONTACT_WAIT_SECONDS;
      setLeft(n);
      timer.current = setInterval(async () => {
        n -= 1;
        if (n > 0) return setLeft(n);
        if (timer.current) clearInterval(timer.current);
        for (let i = 0; i < 3; i++) {
          try {
            const r = await start(first.token);
            setData(r);
            return setPhase("ready");
          } catch (err) {
            if (!(err instanceof ApiError) || err.status !== 425) return setPhase("error");
            await new Promise((res) => setTimeout(res, 1500));
          }
        }
        setPhase("error");
      }, 1000);
    } catch {
      setPhase("error");
    }
  }
  const wa = data ? whatsappUrl(data.whatsapp ?? data.phone, data.draft ?? "") : null;
  return (
    <div className={`${box} space-y-3`}>
      {phase === "idle" && <button type="button" onClick={go} className={solid}><MessageCircle className="h-5 w-5" aria-hidden="true" />{label}</button>}
      {phase === "wait" && (
        <div role="status" aria-live="polite" className="space-y-2">
          <AntiScamBanner />
          <p className="text-base font-semibold text-navy-shell">Fraud check: please wait {left} seconds.</p>
          <p className="text-sm text-slate-800">Never pay a deposit, holding fee or rent before you have seen the property in person or on a live video call.</p>
        </div>
      )}
      {phase === "ready" && (
        <div className="space-y-2">
          <AntiScamBanner />
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${btn} bg-green-700 text-white hover:bg-green-800`}><MessageCircle className="h-5 w-5" aria-hidden="true" />Chat via WhatsApp</a>}
          {data?.phone && <p className="text-sm text-slate-800">Phone: <a className="font-semibold underline" href={`tel:${data.phone.replace(/[^\d+]/g, "")}`}>{data.phone}</a></p>}
        </div>
      )}
      {phase === "error" && <p role="alert" className="text-sm text-red-700">Could not load the contact details. Please try again.</p>}
    </div>
  );
}

function CommercialContact({ apiBase, slug }: { apiBase: string; slug: string }) {
  return <WaitingContact label="Chat via WhatsApp" start={(t) => commercialContactStart(apiBase, slug, t)} />;
}

export function RequestContact({ apiBase, id }: { apiBase: string; id: string }) {
  return <WaitingContact label="Open WhatsApp" start={(t) => requestContactStart(apiBase, id, t)} />;
}
