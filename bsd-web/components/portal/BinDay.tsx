"use client";

import { useState } from "react";
import { binLink } from "@/lib/portal-api";
import { UTILITIES } from "@/lib/portal";
import { btnPrimary } from "./useMember";

// Smart Bin Day: checks the postcode and links out to the council. Bin days are not worked out here.
export default function BinDay({ apiBase }: { apiBase: string }) {
  const [pc, setPc] = useState("");
  const [result, setResult] = useState<{ council: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setResult(null);
        try {
          setResult(await binLink(apiBase, pc));
        } catch (err) {
          setError(err instanceof Error ? err.message : "Please try again.");
        }
      }}
    >
      <p className="font-semibold text-navy-shell"><span aria-hidden="true">{UTILITIES.bin.icon}</span> {UTILITIES.bin.title}</p>
      <p className="mt-1 text-sm text-slate-700">{UTILITIES.bin.line}</p>
      <label htmlFor="bin-pc" className="sr-only">Postcode</label>
      <input id="bin-pc" value={pc} onChange={(e) => setPc(e.target.value)} placeholder="SA1 4PE" maxLength={10} className="mt-3 min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900" />
      <button type="submit" className={`${btnPrimary} mt-2`}>{UTILITIES.bin.cta}</button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {result && (
        <p className="mt-2 text-sm text-slate-800" role="status">
          Your council is {result.council}.{" "}
          <a href={result.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-top-bar underline">Open the council website</a>
        </p>
      )}
    </form>
  );
}
