"use client";

import { useState } from "react";
import { PASS_CODE as T, normalisePassCode, passCodeProblem } from "@/lib/market-home";
import { SITES } from "@/lib/site";

// Apply Privilege Pass Code, shown on listings whose seller offers a pass discount. It checks the shape of the code
// in the browser only (see lib/market-home.ts for why it cannot confirm the code). Nothing is sent or stored.
export default function PassCodeBox({ note }: { note: string | null }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  function check(e: React.FormEvent) {
    e.preventDefault();
    const problem = passCodeProblem(value);
    if (problem) return setResult({ ok: false, text: problem });
    setValue(normalisePassCode(value) ?? value);
    setResult({ ok: true, text: T.ok });
  }

  return (
    <form onSubmit={check} noValidate aria-labelledby="pass-code-h" className="space-y-3 rounded-xl bg-teal-50 p-4 ring-1 ring-teal-200">
      <h2 id="pass-code-h" className="font-heading text-lg font-bold text-teal-950">{T.title}</h2>
      <p className="text-sm text-teal-950">{T.intro}</p>
      {note && <p className="text-sm font-medium text-teal-950">{note}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="pass-code" className="sr-only">{T.label}</label>
        <input
          id="pass-code"
          value={value}
          onChange={(e) => { setValue(e.target.value); setResult(null); }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={16}
          placeholder={T.shape}
          aria-invalid={result?.ok === false ? true : undefined}
          aria-describedby="pass-code-msg"
          className="min-h-12 flex-1 rounded-full border border-teal-300 bg-white px-5 font-mono text-base uppercase text-slate-900"
        />
        <button type="submit" className="press inline-flex min-h-12 items-center justify-center rounded-full bg-teal-700 px-6 text-base font-semibold text-white hover:bg-teal-800">{T.button}</button>
      </div>
      <p id="pass-code-msg" role="status" aria-live="polite" className={`min-h-5 text-sm font-medium ${result?.ok === false ? "text-red-700" : "text-teal-950"}`}>{result?.text}</p>
      <a href={SITES.card.origin} className="inline-flex min-h-12 items-center text-sm font-semibold text-teal-900 underline">{T.getCode}</a>
    </form>
  );
}
