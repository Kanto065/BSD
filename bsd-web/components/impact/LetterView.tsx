"use client";

import { useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { impact, verifyUrl, type Letter } from "@/lib/impact";

// The printable certificate or letter. Print and choose Save as PDF. The full name is shown only to its owner here.

export default function LetterView({ apiBase, code }: { apiBase: string; code: string }) {
  return (
    <HubGate apiBase={apiBase} title="Sign in to open your reference">
      {() => <Inner apiBase={apiBase} code={code} />}
    </HubGate>
  );
}

function Inner({ apiBase, code }: { apiBase: string; code: string }) {
  const [l, setL] = useState<Letter | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => void impact.letter(apiBase, code).then(setL).catch(() => setErr(true)), [apiBase, code]);
  if (err) return <p role="alert" className="text-red-700">That reference was not found on your account.</p>;
  if (!l) return <div aria-busy="true" className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />;
  return (
    <div>
      <button type="button" onClick={() => window.print()} className="press mb-4 min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white print:hidden">Print or save as PDF</button>
      <article className="rounded-2xl border-2 border-navy-shell bg-white p-8 text-slate-900 print:border-0">
        <p className="text-sm font-bold uppercase tracking-wide text-slate-700">BayConnect CIC | Impact & Volunteer Hub</p>
        <h2 className="mt-2 font-heading text-2xl font-bold text-navy-shell">{l.document}</h2>
        <p className="mt-6 text-lg">This is to confirm that <strong>{l.name}</strong> gave <strong>{l.hours} verified volunteering hours</strong> through BayConnect in South Wales and has reached the <strong>{l.tierLabel}</strong> tier.</p>
        <p className="mt-4">Issued: {new Date(l.issuedAt).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric" })}</p>
        <p className="mt-4 text-sm">Reference ID: <strong>{l.code}</strong><br />Verify at {verifyUrl(l.code)}</p>
        <p className="mt-6 text-xs text-slate-700">Volunteering is flexible and carries no contractual hours. {/* CLIENT-REVIEW: letterhead, signatory and signature to be supplied by the client. */}</p>
      </article>
    </div>
  );
}
