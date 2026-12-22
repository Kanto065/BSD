"use client";

import Link from "next/link";
import { useEffect } from "react";
import { NEW_LABELS as T } from "@/lib/card-labels";
import InstallButton from "@/components/hub/InstallButton";
import { SHELL } from "@/lib/hub-shell-i18n";
import { LIVE_PASS } from "@/lib/pass-doc";
import PassCard from "./PassCard";
import PassOffers from "./PassOffers";
import { ClaimPanel, ConflictPanel, DriftNote, ErrorLine, JoinPanel, OfflineNote, outlineBtn, Panel, SignInPanel, SuspendedPanel, solidBtn } from "./PassPanels";
import { usePass } from "./usePass";

const ACCOUNT = "https://bsd.wales/account";

/**
 * The pass page body. `fallback` is shown to visitors who are not signed in (the home page passes the marketing
 * placeholder). Everything else is the member flow: join, claim, live pass, conflict, suspended, offline.
 */
export default function PassApp({ apiBase, fallback }: { apiBase: string; fallback?: React.ReactNode }) {
  const p = usePass(apiBase);

  // Register the app shell worker. It never sees a token (see public/sw.js).
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  // The home page is wide for visitors, the pass itself is always one phone wide.
  return p.view === "signin" && fallback && !p.loadFailed ? fallback : <div className="mx-auto w-full max-w-md">{body()}</div>;

  function body() {
  if (p.loadFailed && p.view === "loading") {
    return (
      <Panel title={T.loadFailed}>
        <button type="button" className={solidBtn} onClick={() => void p.reload()}>
          {T.retry}
        </button>
      </Panel>
    );
  }

  switch (p.view) {
    case "loading":
      return <div role="status" aria-label={T.loading} className="h-72 motion-safe:animate-pulse rounded-3xl bg-white/10" />;
    case "signin":
      return <SignInPanel href={ACCOUNT} />;
    case "join":
      return <JoinPanel busy={p.busy} failed={p.joinFailed} onJoin={() => void p.join()} />;
    case "claim":
      return <ClaimPanel busy={p.busy} error={p.error} onClaim={() => void p.claim()} />;
    case "suspended":
      return <SuspendedPanel />;
    default:
      break;
  }

  const ready = p.view === "ready";
  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-heading text-2xl font-bold text-white">{LIVE_PASS.title}</h1>
        <p className="mt-1 text-sm text-slate-300">{LIVE_PASS.tagline}</p>
      </header>
      {p.view === "conflict" && <ConflictPanel busy={p.busy} error={p.error} onMove={() => void p.move()} />}
      {p.view === "offline" && <OfflineNote />}
      {ready && p.drifted && <DriftNote />}
      {p.pass && p.view !== "conflict" && (
        <PassCard pass={p.pass} now={p.now} token={ready ? p.token : null} secondsLeft={p.secondsLeft} interval={p.interval} offline={p.view === "offline"} />
      )}
      {p.error && p.view !== "conflict" && <ErrorLine>{p.error}</ErrorLine>}
      <div className="flex flex-wrap items-center gap-3">
        {ready && (
          <p role="status" className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-green-300">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-green-400" />
            {LIVE_PASS.online}
          </p>
        )}
        <Link href="/savings" className={outlineBtn}>
          {T.savingsLink}
        </Link>
      </div>
      <InstallButton label={LIVE_PASS.save} ios={SHELL.en.installIos} other={SHELL.en.installOther} />
      <PassOffers apiBase={apiBase} device={p.device} canReveal={ready} />
    </div>
  );
}
}
