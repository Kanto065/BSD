"use client";

import { useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { card, field, label } from "@/components/hub/ui";
import { impact } from "@/lib/impact";

// The poster QR opens /volunteer/checkin?t=TOKEN. One scan checks in, the next scan at the place checks out.

export default function Checkin({ apiBase }: { apiBase: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to check in">
      {() => <Inner apiBase={apiBase} />}
    </HubGate>
  );
}

function Inner({ apiBase }: { apiBase: string }) {
  const [token, setToken] = useState("");
  const [res, setRes] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setToken(new URLSearchParams(window.location.search).get("t") ?? ""), []);

  async function go() {
    setBusy(true);
    try {
      const r = await impact.checkin(apiBase, token.trim());
      setRes({ ok: true, text: r.action === "IN" ? `Checked in to ${r.title}. Scan the same code again when you finish.` : `Checked out of ${r.title}. ${r.minutes} minutes were added to your hours.` });
    } catch (e) {
      setRes({ ok: false, text: e instanceof ApiError ? e.message : "Could not check in." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={card}>
      <label className={label} htmlFor="ck-t">Check-in code</label>
      <input id="ck-t" value={token} onChange={(e) => setToken(e.target.value)} className={field} autoComplete="off" />
      <p className="mt-1 text-sm text-slate-700">Scanning the poster with your camera fills this in for you.</p>
      <button type="button" disabled={busy || token.trim().length < 8} onClick={() => void go()} className="press mt-4 min-h-12 rounded-full bg-top-bar px-8 font-semibold text-white disabled:opacity-60">{busy ? "Checking..." : "Check in or out"}</button>
      {res && <p role={res.ok ? "status" : "alert"} className={`mt-4 font-semibold ${res.ok ? "text-emerald-900" : "text-red-800"}`}>{res.text}</p>}
    </div>
  );
}
