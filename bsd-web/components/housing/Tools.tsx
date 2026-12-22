"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  RED_FLAGS, TOOLS_DISCLAIMER, depositCap, guarantorAdvance, highlightFlags, pcmToPw, penceToPounds, poundsToPence, pwToPcm,
} from "@/lib/housing-tools";

// Housing tools. Everything runs in the browser, nothing is sent anywhere. Guide only, not legal advice.
// CLIENT-REVIEW: the deposit cap weeks come from the admin setting (default 5) because Welsh rules differ.

type TaxRow = { district: string; authority: string; band: string; monthlyPence: number | null; note: string | null };
const card = "rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const h2 = "font-heading text-lg font-bold text-navy-shell";
const Guide = () => <p className="mt-3 text-xs font-semibold text-slate-700">{TOOLS_DISCLAIMER}</p>;

// The named services in the document. CLIENT-REVIEW: no public page for a Swansea University guarantor scheme was found,
// so that link opens the international accommodation page.
const GUARANTORS = [
  { name: "Swansea University: ask about its International Student Guarantor Scheme", url: "https://www.swansea.ac.uk/accommodation/international-students/" },
  { name: "Housing Hand", url: "https://housinghand.com" },
  { name: "Rent Guarantor", url: "https://www.rentguarantor.com" },
];

export default function Tools({ capWeeks, taxRows, weekly }: { capWeeks: number; taxRows: TaxRow[]; weekly?: string }) {
  return (
    <div className="space-y-6">
      <RentCalc capWeeks={capWeeks} weekly={weekly} />
      <Guarantor />
      <Contract />
      <CouncilTax rows={taxRows} />
      <section className={card} aria-labelledby="epc-h">
        <h2 id="epc-h" className={h2}>Energy rating (EPC) filter</h2>
        <p className="mt-2 text-slate-800">Show only homes with a good energy rating, so winter bills do not cost more than the rent.</p>
        <Link href="/housing/search?epc=C" className="press mt-3 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Show EPC A-C homes</Link>
      </section>
    </div>
  );
}

function RentCalc({ capWeeks, weekly = "" }: { capWeeks: number; weekly?: string }) {
  const [mode, setMode] = useState<"PW" | "PCM">("PW");
  const [val, setVal] = useState(weekly);
  const pence = poundsToPence(val);
  const pw = pence === null ? null : mode === "PW" ? pence : pcmToPw(pence);
  const pcm = pence === null ? null : mode === "PCM" ? pence : pwToPcm(pence);
  return (
    <section className={card} aria-labelledby="rc-h">
      <h2 id="rc-h" className={`${h2} scroll-mt-24`}>Rent PW to PCM and Deposit Cap Calculator</h2>
      <p className="mt-2 text-slate-800">£100 a week is about £433 a month, not £400. Enter the rent you were quoted.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">I was quoted
          <select value={mode} onChange={(e) => setMode(e.target.value as "PW" | "PCM")} className={input}><option value="PW">Weekly rent (PW)</option><option value="PCM">Monthly rent (PCM)</option></select>
        </label>
        <label className="text-sm font-semibold">Rent (£)
          <input value={val} onChange={(e) => setVal(e.target.value)} inputMode="decimal" placeholder="100" className={input} />
        </label>
      </div>
      <div aria-live="polite" className="mt-4 grid gap-2 sm:grid-cols-3">
        {pw !== null && pcm !== null ? (
          <>
            <Result label="Weekly (PW)" value={penceToPounds(pw)} />
            <Result label="Monthly (PCM)" value={penceToPounds(pcm)} />
            <Result label={`Deposit cap (${capWeeks} weeks)`} value={penceToPounds(depositCap(pw, capWeeks))} />
          </>
        ) : <p className="text-sm text-slate-700">Enter an amount to see the result.</p>}
      </div>
      <p className="mt-3 text-sm text-slate-800">The deposit cap uses {capWeeks} weeks of rent. Welsh tenancy rules differ from England, so check the current rules before you pay. Never pay a deposit before you have seen the property.</p>
      <Guide />
    </section>
  );
}

const Result = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200"><p className="text-xs font-semibold text-slate-700">{label}</p><p className="text-xl font-bold text-navy-shell">{value}</p></div>
);

function Guarantor() {
  const [pcmVal, setPcmVal] = useState("");
  const [months, setMonths] = useState(6);
  const pence = poundsToPence(pcmVal);
  return (
    <section className={card} aria-labelledby="g-h">
      <h2 id="g-h" className={`${h2} scroll-mt-24`}>UK Guarantor and rent in advance</h2>
      <p className="mt-2 text-slate-800">Without a UK guarantor, some landlords ask for 6 or 12 months of rent up front. Work out how much that could be, then look at guarantor schemes before you agree.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Monthly rent (£)<input value={pcmVal} onChange={(e) => setPcmVal(e.target.value)} inputMode="decimal" placeholder="450" className={input} /></label>
        <label className="text-sm font-semibold">Months asked for<select value={months} onChange={(e) => setMonths(Number(e.target.value))} className={input}><option value={6}>6 months</option><option value={12}>12 months</option></select></label>
      </div>
      <div aria-live="polite" className="mt-4">{pence !== null ? <Result label="Required rent advance without a guarantor" value={penceToPounds(guarantorAdvance(pence, months))} /> : <p className="text-sm text-slate-700">Enter the monthly rent to see the result.</p>}</div>
      <p className="mt-3 text-sm text-slate-800">These services may act as your guarantor. Compare the cost and the terms first. See also <Link className="font-semibold underline" href="/housing/help">Help and signposts</Link>.</p>
      <ul role="list" className="mt-3 grid gap-2">
        {GUARANTORS.map((g) => <li key={g.name}><a href={g.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center rounded-lg border border-slate-300 px-4 py-2 font-semibold text-navy-shell hover:border-top-bar">{g.name}</a></li>)}
      </ul>
      <Guide />
    </section>
  );
}

function Contract() {
  const [text, setText] = useState("");
  const { segments, found } = useMemo(() => highlightFlags(text), [text]);
  return (
    <section className={card} aria-labelledby="c-h">
      <h2 id="c-h" className={`${h2} scroll-mt-24`}>Tenancy agreement red flag checklist</h2>
      <p className="mt-2 text-slate-800">Paste text from your agreement. Words that often need a closer look are highlighted. This is a fixed list of phrases, it does not read or judge the whole contract. Nothing you paste leaves your device.</p>
      <label htmlFor="ct" className="mt-3 block text-sm font-semibold">Agreement text</label>
      <textarea id="ct" rows={6} value={text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base" />
      {text && (
        <div className="mt-3 space-y-3" aria-live="polite">
          <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-relaxed ring-1 ring-slate-200">
            {segments.map((s, i) => s.flag ? <mark key={i} className="rounded bg-amber-200 px-0.5 font-semibold text-slate-900">{s.text}</mark> : <span key={i}>{s.text}</span>)}
          </p>
          {found.length ? (
            <ul role="list" className="space-y-2">{found.map((f) => <li key={f.id} className="text-sm"><span className="font-semibold">{f.title}.</span> {f.why}</li>)}</ul>
          ) : <p className="text-sm text-slate-800">None of the listed phrases were found. That does not mean the agreement is safe. Read it all before you sign.</p>}
        </div>
      )}
      <details className="mt-4">
        <summary className="min-h-12 cursor-pointer py-3 text-sm font-semibold text-navy-shell">Full checklist: what to look for</summary>
        <ul role="list" className="mt-1 space-y-2">{RED_FLAGS.map((f) => <li key={f.id} className="text-sm"><span className="font-semibold">{f.title}.</span> {f.why}</li>)}</ul>
      </details>
      <Guide />
    </section>
  );
}

function CouncilTax({ rows }: { rows: TaxRow[] }) {
  const [d, setD] = useState("");
  const key = d.trim().toUpperCase().split(/\s+/)[0] ?? "";
  const row = rows.find((r) => r.district === key);
  return (
    <section className={card} aria-labelledby="t-h">
      <h2 id="t-h" className={`${h2} scroll-mt-24`}>Council Tax band checker</h2>
      <p className="mt-2 text-slate-800">Enter a postcode area such as SA1 to see the typical council tax band. Students on full-time courses are usually exempt. This is an estimate for the area, not the band of one property.</p>
      <label htmlFor="ctd" className="mt-3 block text-sm font-semibold">Postcode area</label>
      <input id="ctd" value={d} onChange={(e) => setD(e.target.value)} placeholder="SA1" maxLength={8} className={`${input} uppercase sm:max-w-xs`} />
      <div aria-live="polite" className="mt-3 text-sm text-slate-900">
        {!key ? null : row ? <p><span className="font-semibold">{row.authority}: Band {row.band}</span>{row.monthlyPence !== null && ` (about ${penceToPounds(row.monthlyPence)} a month)`}.{row.note && ` ${row.note}`}</p> : <p>We do not have council tax figures for {key} yet. Ask the council or check your tenancy agreement.</p>}
      </div>
      <Guide />
    </section>
  );
}
