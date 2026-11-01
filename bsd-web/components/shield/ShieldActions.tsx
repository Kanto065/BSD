"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Send, ShieldCheck, UserCheck } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { memberCall } from "@/lib/member-api";
import { SHIELD_BANNER, sendShield, type ShieldKind, type ShieldTarget } from "@/lib/shield-api";

// The Privacy Shield action row for a listing in Privacy First / Secure Mode (Master Document, Directory 4.D and
// Marketplace). No phone or WhatsApp is on the page. Signed in members write a secure message or ask for contact
// details, the owner decides, and the answer arrives in the member's messages.

const btn = "press touch-manipulation select-none inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold disabled:opacity-60";
const solid = `${btn} bg-slate-900 text-white hover:bg-slate-700`;
const outline = `${btn} border border-slate-300 bg-white text-slate-900 hover:border-slate-900`;

export function ShieldBanner() {
  return (
    <p role="note" className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 ring-1 ring-amber-300">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      {SHIELD_BANNER}
    </p>
  );
}

export default function ShieldActions({ apiBase, target, slug, signInHref, messagesHref }: { apiBase: string; target: ShieldTarget; slug: string; signInHref: string; messagesHref: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [kind, setKind] = useState<ShieldKind | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    memberCall(apiBase, "me").then((r) => setSignedIn(Boolean(r.user))).catch(() => setSignedIn(false));
  }, [apiBase]);

  function open(k: ShieldKind) {
    setKind(kind === k ? null : k);
    setMsg(null);
    if (k === "CONTACT_REQUEST" && !text) setText("Hello, may I have your contact details please?");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!kind) return;
    setBusy(true);
    setMsg(null);
    try {
      await sendShield(apiBase, target, slug, kind, text);
      setMsg({ ok: true, text: kind === "CONTACT_REQUEST" ? "Request sent. The owner decides whether to share contact details. Check your messages for the answer." : "Message sent. The owner replies in your messages." });
      setText("");
      setKind(null);
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError ? err.fieldErrors.body ?? err.message : "Could not send. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3" data-testid="shield-actions">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        Secure Privacy Mode: contact details are private.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => open("MESSAGE")} aria-expanded={kind === "MESSAGE"} className={solid}>
          <Send className="h-5 w-5" aria-hidden="true" />
          Send Secure Message
        </button>
        <button type="button" onClick={() => open("CONTACT_REQUEST")} aria-expanded={kind === "CONTACT_REQUEST"} className={outline}>
          <UserCheck className="h-5 w-5" aria-hidden="true" />
          Request Contact Details
        </button>
      </div>
      {kind && signedIn === false && (
        <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900">
          Please <Link href={signInHref} className="font-semibold underline">sign in</Link> to send a message. Your BayConnect account works on every site.
        </p>
      )}
      {kind && signedIn && (
        <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <ShieldBanner />
          <label htmlFor="shield-text" className="block text-sm font-semibold text-slate-900">{kind === "CONTACT_REQUEST" ? "Your request" : "Your message"}</label>
          <textarea id="shield-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900" />
          <button type="submit" disabled={busy} className={solid}>{busy ? "Sending..." : kind === "CONTACT_REQUEST" ? "Request Contact Details" : "Send Secure Message"}</button>
        </form>
      )}
      <p role="status" aria-live="polite" className={`min-h-5 text-sm ${msg?.ok === false ? "text-red-700" : "text-slate-900"}`}>
        {msg?.text}
        {msg?.ok && (
          <>
            {" "}
            <Link href={messagesHref} className="font-semibold underline">Open my messages</Link>
          </>
        )}
      </p>
    </div>
  );
}
