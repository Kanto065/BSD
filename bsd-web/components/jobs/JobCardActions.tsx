"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, MessageCircle, Zap } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { LOCKED_LABEL } from "@/lib/jobs-api";

// The action grid on a feed card. A visitor who is not signed in goes to the job page, which holds the sign in form.

const btn = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-60";

export default function JobCardActions({ apiBase, jobId, title }: { apiBase: string; jobId: string; title: string }) {
  const router = useRouter();
  const [done, setDone] = useState<{ applied?: boolean; saved?: boolean; locked?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMsg("");
    try { await fn(); } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) router.push(`/jobs/${jobId}`);
      else if (e instanceof ApiError && e.code === "ukvi_locked") setDone((d) => ({ ...d, locked: true }));
      else setMsg(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }
  const apply = () => run(async () => { await apiCall(apiBase, `jobs/${jobId}/apply`, { method: "POST", body: {} }); setDone((d) => ({ ...d, applied: true })); });
  const save = () => run(async () => { await apiCall(apiBase, `jobs/${jobId}/save`, { method: done.saved ? "DELETE" : "POST" }); setDone((d) => ({ ...d, saved: !d.saved })); });
  const whatsapp = () => run(async () => {
    const r = await apiCall<{ whatsapp: string }>(apiBase, `jobs/${jobId}/contact`);
    window.location.assign(`https://wa.me/${r.whatsapp.replace(/\D/g, "").replace(/^0/, "44")}`);
  });

  return (
    <div className="mt-3" aria-live="polite">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={apply} disabled={busy || done.applied || done.locked} aria-label={`1-Tap Profile Apply: ${title}`} className={`${btn} bg-top-bar text-white hover:bg-navy-shell`}>
          <Zap className="size-4" aria-hidden="true" />{done.applied ? "Applied" : done.locked ? LOCKED_LABEL : "1-Tap Profile Apply"}
        </button>
        <button type="button" onClick={whatsapp} disabled={busy} className={`${btn} text-slate-900 ring-1 ring-inset ring-slate-300`}><MessageCircle className="size-4" aria-hidden="true" />WhatsApp Employer</button>
        <button type="button" onClick={save} disabled={busy} aria-pressed={!!done.saved} className={`${btn} text-slate-900 ring-1 ring-inset ring-slate-300`}><Bookmark className={`size-4 ${done.saved ? "fill-current" : ""}`} aria-hidden="true" />{done.saved ? "Saved" : "Save"}</button>
      </div>
      {msg && <p role="alert" className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}
