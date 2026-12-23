"use client";

import { useState } from "react";
import Link from "next/link";
import ScannerCamera, { type CameraProblem } from "@/components/card/ScannerCamera";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";

type Result = { result: "checked_in"; role: string; minutes: number; credits: number } | { result: "already" };

export default function VolunteerScan({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to log your volunteer hours">{() => <Scan apiBase={apiBase} />}</HubGate>;
}

function Scan({ apiBase }: { apiBase: string }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [done, setDone] = useState<Result | null>(null);
  const [error, setError] = useState("");

  // Reading stops after one code, so one QR never sends a stream of requests.
  async function read(token: string) {
    if (busy || done || error || token.length < 10 || token.length > 200) return;
    setBusy(true);
    try {
      setDone(await apiCall<Result>(apiBase, "events/volunteer/scan", { body: { token } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally { setBusy(false); }
  }

  const btn = "press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell";
  if (done) {
    return (
      <div role="status" className="rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-300">
        <p className="font-heading text-xl font-bold text-emerald-950">{done.result === "checked_in" ? `Checked in for ${done.role}` : "You are already checked in"}</p>
        {done.result === "checked_in" && <p className="mt-1 text-emerald-950">{done.minutes} minutes logged, {done.credits} Community Impact Credits added.</p>}
        <Link href="/events/volunteer#mine" className="press mt-2 inline-flex min-h-12 items-center font-semibold text-emerald-950 underline">See my volunteer hours</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {!on && <button type="button" className={btn} onClick={() => setOn(true)}>Start camera</button>}
      {on && !problem && !error && <ScannerCamera paused={busy} onRead={(t) => void read(t)} onProblem={setProblem} />}
      {problem && <p role="alert" className="text-amber-900">{problem === "denied" ? "Camera access was refused. Allow it in your browser, or show your volunteer code to the organiser." : "No camera found. Show your volunteer code to the organiser instead."}</p>}
      {error && <div role="alert"><p className="text-red-700">{error}</p><button type="button" className={`${btn} mt-3`} onClick={() => setError("")}>Scan again</button></div>}
    </div>
  );
}
