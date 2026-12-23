"use client";

import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { tile } from "@/components/care/ui";
import { A, btnOutline, card, field, label } from "@/components/hub/ui";
import {
  CHECKLIST, STUDENT_CARDS, getChecklist, getSavings, gbp, mergeDays, progressLine, putChecklist, readDays, writeDays, type Destination, type Option,
} from "@/lib/travel";

// Tab 1 is the 7 day checklist (ticks kept in the browser and, when signed in, on the account). Tab 2 is Student Travel &
// Savings with the calculator. The tabs switch on the client, so nothing is fetched to flip between them.

export default function SettleHub({ apiBase, destinations }: { apiBase: string; destinations: Destination[] }) {
  const [tab, setTab] = useState<"list" | "save">("list");
  const [days, setDays] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    const local = readDays();
    setDays(local);
    getChecklist(apiBase)
      .then(async (r) => {
        const merged = mergeDays(local, r.days);
        setDays(merged);
        writeDays(merged);
        if (merged.length !== r.days.length) await putChecklist(apiBase, merged);
        setSynced(true);
      })
      .catch(() => {}); // signed out: the browser copy is enough
  }, [apiBase]);

  // The Student Transit chip points at #student-transit, which opens the second tab.
  useEffect(() => {
    const go = () => window.location.hash === "#student-transit" && setTab("save");
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);

  function toggle(day: number) {
    const next = days.includes(day) ? days.filter((d) => d !== day) : mergeDays(days, [day]);
    setDays(next);
    writeDays(next);
    if (synced) void putChecklist(apiBase, next).catch(() => {});
  }

  const tabBtn = (on: boolean) => `press min-h-12 flex-1 rounded-xl px-3 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-slate-200 text-slate-800"}`;
  return (
    <div id="student-transit" className="scroll-mt-28">
      <div role="tablist" aria-label="Settlement hub" className="flex gap-2">
        <button role="tab" id="t-list" aria-selected={tab === "list"} aria-controls="p-list" type="button" className={tabBtn(tab === "list")} onClick={() => setTab("list")}>7-Day Settlement Checklist</button>
        <button role="tab" id="t-save" aria-selected={tab === "save"} aria-controls="p-save" type="button" className={tabBtn(tab === "save")} onClick={() => setTab("save")}>Student Travel & Savings</button>
      </div>

      {tab === "list" ? (
        <div role="tabpanel" id="p-list" aria-labelledby="t-list" className="mt-4">
          <p className="font-semibold text-navy-shell">{progressLine(days.length)}</p>
          <div role="progressbar" aria-label="Onboarding progress" aria-valuemin={0} aria-valuemax={7} aria-valuenow={days.length} className="mt-2 h-3 overflow-hidden rounded-full bg-slate-300">
            <div className="h-full bg-top-bar transition-[width]" style={{ width: `${(days.length / 7) * 100}%` }} />
          </div>
          <ul role="list" className="mt-4 space-y-2">
            {CHECKLIST.map((d) => {
              const isOpen = open === d.day;
              const done = days.includes(d.day);
              return (
                <li key={d.day} className="rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center gap-1">
                    <label className="flex min-h-12 min-w-12 cursor-pointer items-center justify-center">
                      <input type="checkbox" checked={done} onChange={() => toggle(d.day)} className="h-6 w-6 accent-top-bar" aria-label={`Day ${d.day} done`} />
                    </label>
                    <button type="button" aria-expanded={isOpen} aria-controls={isOpen ? `day-${d.day}` : undefined} onClick={() => setOpen(isOpen ? null : d.day)} className="press flex min-h-12 flex-1 items-center justify-between gap-2 py-2 pr-3 text-left font-semibold text-navy-shell">
                      <span>{d.title} (Day {d.day})</span>
                      <ChevronRight aria-hidden="true" className={`size-5 shrink-0 text-slate-400 ${isOpen ? "rotate-90" : ""}`} />
                    </button>
                  </div>
                  {isOpen && (
                    <div id={`day-${d.day}`} className="px-4 pb-4">
                      <p className="text-slate-700">{d.summary}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {d.ctas.map((c) => <A key={c.label} href={c.href} className={`${btnOutline} text-sm`}>{c.label}</A>)}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-slate-700">{synced ? "Your ticks are saved to your BayConnect account." : "Your ticks are saved in this browser. Sign in to keep them on your account."}</p>
          <A href="/portal/newcomers" className={`${btnOutline} mt-3`}>Open Full 7-Day Settlement Guide</A>
        </div>
      ) : (
        <div role="tabpanel" id="p-save" aria-labelledby="t-save" className="mt-4">
          <Calculator apiBase={apiBase} destinations={destinations} />
          <ul role="list" className="mt-4 grid gap-2 sm:grid-cols-2">
            {STUDENT_CARDS.map((c) => (
              <li key={c.title} className="min-w-0">
                <A href={c.href} className={`${tile} hover:border-impact-teal`}>
                  <span className="min-w-0">
                    <span className="block font-semibold text-navy-shell">{c.title}</span>
                    <span className="block truncate text-sm text-slate-600">{c.lines[0]}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-slate-400" />
                </A>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Calculator({ apiBase, destinations }: { apiBase: string; destinations: Destination[] }) {
  const options = destinations.filter((d) => d.key !== "OTHER");
  const [to, setTo] = useState("");
  const [res, setRes] = useState<{ destination: string; options: Option[]; splitTicketTip: boolean } | null>(null);
  const [err, setErr] = useState("");
  async function pick(key: string) {
    setTo(key);
    setErr("");
    setRes(null);
    if (!key) return;
    try {
      setRes(await getSavings(apiBase, key));
    } catch {
      setErr("Could not work that out right now.");
    }
  }
  return (
    <div className={`${card} mt-4`}>
      <h3 className="font-heading text-lg font-bold text-navy-shell">Student Travel Savings Calculator</h3>
      <label className={`${label} mt-2`} htmlFor="calc-to">Select Route: Swansea</label>
      <select id="calc-to" value={to} onChange={(e) => void pick(e.target.value)} className={field}>
        <option value="">Choose a destination</option>
        {options.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
      </select>
      {err && <p role="alert" className="mt-2 text-red-700">{err}</p>}
      {res && (
        <div role="status" className="mt-3">
          {res.options.length === 0 ? <p className="text-slate-700">No fares are listed for {res.destination} yet.</p> : (
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Cheapest option first for {res.destination}</caption>
              <thead><tr className="border-b border-slate-300 text-slate-700"><th scope="col" className="py-2">Option</th><th scope="col" className="py-2 text-right">Cost</th></tr></thead>
              <tbody>
                {res.options.map((o, i) => (
                  <tr key={o.label} className="border-b border-slate-200">
                    <td className="py-2 pr-2"><span className="font-semibold text-slate-900">{o.label}</span>{i === 0 && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">Cheapest</span>}<br /><span className="text-slate-700">{o.note}</span></td>
                    <td className="py-2 text-right font-bold text-navy-shell">{gbp(o.pence)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {res.splitTicketTip && <p className="mt-2 text-sm text-slate-800">Split-ticketing tip: buying two shorter tickets can cost less when a train fare is over £40.</p>}
          <p className="mt-2 text-sm text-slate-700">Show your verified Student Pass on the bus for student fare validation.</p>
        </div>
      )}
    </div>
  );
}
