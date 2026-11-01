"use client";

import { useCallback, useEffect, useState } from "react";
import { joinModule, memberCall, type Member } from "@/lib/member-api";
import { sessionView } from "@/lib/member-session";

const ACCOUNT = "https://bsd.wales/account";
export const btn = "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold touch-manipulation select-none motion-safe:transition-transform active:scale-[0.98] disabled:opacity-60";
export const btnPrimary = `${btn} bg-top-bar text-white hover:bg-navy-shell`;
export const btnGhost = `${btn} border border-slate-300 bg-white text-navy-shell hover:bg-slate-50`;

/** The signed in member on the hub (or null), and whether they have joined it. */
// One /auth/me call is shared by every component on the page.
let inflight: Promise<Member | null> | null = null;
const loadMe = (apiBase: string) =>
  (inflight ??= memberCall(apiBase, "me")
    .then((r) => r.user ?? null)
    .catch(() => null)
    .finally(() => setTimeout(() => (inflight = null), 1000)));

export function useMember(apiBase: string) {
  const [member, setMember] = useState<Member | null>(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    void loadMe(apiBase).then((m) => {
      setMember(m);
      setChecking(false);
    });
  }, [apiBase]);
  const join = useCallback(async () => {
    const r = await joinModule(apiBase, "HUB");
    setMember(r.user ?? member);
  }, [apiBase, member]);
  return { member, checking, view: sessionView(member, "hub"), join, setMember };
}

/** Sign in or join prompt for anything that is saved to the account. */
export function NeedHub({ view, join, what }: { view: "out" | "join" | "in"; join: () => Promise<void>; what: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (view === "in") return null;
  return (
    <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
      <p>{view === "out" ? `Sign in to ${what}.` : `Join BayConnect to ${what}.`}</p>
      {view === "out" ? (
        <a href={ACCOUNT} className={`${btnPrimary} mt-3`}>Sign in</a>
      ) : (
        <button
          type="button"
          disabled={busy}
          className={`${btnPrimary} mt-3`}
          onClick={async () => {
            setBusy(true);
            setFailed(false);
            try {
              await join();
            } catch {
              setFailed(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Joining..." : "Join BayConnect"}
        </button>
      )}
      {failed && <p role="alert" className="mt-2 text-red-800">Could not join. Please try again.</p>}
    </div>
  );
}
