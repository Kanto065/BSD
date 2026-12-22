"use client";

import { useId, useState } from "react";
import { Award, Leaf, Share2, Star } from "lucide-react";
import { PUBLIC_LABELS as T } from "@/lib/pass-site-labels";
import { SAVINGS } from "@/lib/pass-doc";
import { annualSaving, PERCENT, SPEND } from "@/lib/calculator";
import { SITES } from "@/lib/site";

const KEY = "bsd-champion";

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm font-semibold text-bc-shell">
        <span>{label}</span>
        <span className="shrink-0 text-base text-teal-800">£{value} / month</span>
      </label>
      <input id={id} type="range" min={0} max={SPEND.max} step={SPEND.step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 h-12 w-full cursor-pointer accent-teal-700" />
    </div>
  );
}

/** The three community badges. A badge that is not earned yet says how to earn it. */
export function Badges({ champion, eco, hero }: { champion: boolean; eco: boolean; hero: boolean }) {
  const rows = [
    { name: SAVINGS.badges.champion, on: champion, how: "Share your projected savings", Icon: Award },
    { name: SAVINGS.badges.eco, on: eco, how: "Use your pass at 3 local shops", Icon: Leaf },
    { name: SAVINGS.badges.hero, on: hero, how: "Use 10 discounts", Icon: Star },
  ];
  return (
    <ul role="list" className="grid gap-3 sm:grid-cols-3">
      {rows.map(({ name, on, how, Icon }) => (
        <li key={name} className={`flex items-center gap-3 rounded-xl p-3 ${on ? "bg-amber-100 text-amber-950" : "bg-slate-100 text-slate-700"}`}>
          <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span className="text-sm"><span className="block font-semibold">{name}</span>{on ? "Unlocked" : how}</span>
        </li>
      ))}
    </ul>
  );
}
export const championUnlocked = () => {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
};

export default function Calculator() {
  const [dining, setDining] = useState(150);
  const [grocery, setGrocery] = useState(200);
  const [note, setNote] = useState("");
  const total = annualSaving(dining, PERCENT.start) + annualSaving(grocery, PERCENT.start);

  async function share() {
    const text = `My projected saving with the BayConnect Privilege Pass is £${total} a year. Get your free pass at ${SITES.card.origin}`;
    try {
      if (typeof navigator.share === "function") await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
      }
      try { localStorage.setItem(KEY, "1"); } catch { /* storage can be blocked */ }
      setNote(`${typeof navigator.share === "function" ? "Shared" : "Copied, ready to paste"}. ${SAVINGS.badges.champion} badge unlocked.`);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setNote("Could not share. Please try again.");
    }
  }

  return (
    <div className="space-y-6 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
      <Slider label={SAVINGS.dining} value={dining} onChange={setDining} />
      <Slider label={SAVINGS.grocery} value={grocery} onChange={setGrocery} />
      <div className="rounded-xl bg-teal-50 p-4 text-center" aria-live="polite">
        <p className="text-sm font-semibold text-teal-900">{SAVINGS.result}</p>
        <p className="font-heading text-4xl font-bold tabular-nums text-teal-800">£{total} / Year</p>
      </div>
      <button type="button" onClick={() => void share()} className="press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800">
        <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        {SAVINGS.share}
      </button>
      <p role="status" className="text-sm font-semibold text-teal-900 empty:hidden">{note}</p>
      <p className="text-sm text-slate-600">{T.calcNote}</p>
    </div>
  );
}
