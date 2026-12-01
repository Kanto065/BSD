"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProgress, setProgress, type ChecklistItem } from "@/lib/portal-api";
import { CHECKLIST, groupByDay, progressPercent } from "@/lib/portal";
import { NeedHub, btnPrimary, useMember } from "./useMember";

// The 30 day checklist. "preview" shows an accordion of Days 1 to 3, "full" shows all 30 days. Ticks are saved per member.

export default function Checklist({ apiBase, items, mode }: { apiBase: string; items: ChecklistItem[]; mode: "preview" | "full" }) {
  const { view, join } = useMember(apiBase);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);

  useEffect(() => {
    if (view !== "in") return;
    getProgress(apiBase).then((r) => setDone(new Set(r.done))).catch(() => setError(true));
  }, [apiBase, view]);

  async function toggle(id: string) {
    const next = !done.has(id);
    const copy = new Set(done);
    next ? copy.add(id) : copy.delete(id);
    setDone(copy);
    setError(false);
    try {
      await setProgress(apiBase, id, next);
    } catch {
      setDone(done); // put the tick back as it was
      setError(true);
    }
  }

  const last = mode === "preview" ? CHECKLIST.previewDays : 30;
  const byDay = new Map(groupByDay(items).map((g) => [g.day, g.items]));
  const days = Array.from({ length: last }, (_, i) => i + 1);
  const shown = items.filter((i) => i.day <= last);
  const pct = progressPercent(shown.filter((i) => done.has(i.id)).length, shown.length);

  return (
    <div>
      {view === "in" && shown.length > 0 && (
        <div className="mb-3" aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
            <div className="h-full rounded-full bg-top-bar motion-safe:transition-[width]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-sm text-slate-700">{pct}% done</p>
        </div>
      )}
      <NeedHub view={view} join={join} what="save your checklist progress" />
      {error && <p role="alert" className="my-2 text-sm text-red-700">Could not save your progress. Please try again.</p>}
      <div className="mt-3 space-y-2">
        {days.map((day) => {
          const list = byDay.get(day) ?? [];
          return (
            <details key={day} open={mode === "full" && list.length > 0} className="group rounded-xl border border-slate-200 bg-white">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold text-navy-shell">
                <span>Day {day}</span>
                <span aria-hidden="true" className="text-slate-500 group-open:rotate-180">▾</span>
              </summary>
              <div className="border-t border-slate-100 px-4 py-2">
                {list.length === 0 ? (
                  <p className="py-2 text-sm text-slate-600">{CHECKLIST.empty}</p>
                ) : (
                  <ul role="list">
                    {list.map((i) => (
                      <li key={i.id}>
                        <label className="flex min-h-12 items-start gap-3 py-2">
                          <input
                            type="checkbox"
                            checked={done.has(i.id)}
                            disabled={view !== "in"}
                            onChange={() => void toggle(i.id)}
                            className="mt-0.5 h-6 w-6 shrink-0 accent-teal-700"
                          />
                          <span>
                            <span className={done.has(i.id) ? "text-slate-500 line-through" : "text-slate-900"}>{i.title}</span>
                            {i.detail && <span className="mt-0.5 block text-sm text-slate-600">{i.detail}</span>}
                          </span>
                        </label>
                        {/* Portal to Care (MOD-004 to MOD-013): a confidential request straight from the checklist. */}
                        <Link href="/care/request" className="-mt-1 ml-9 inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline underline-offset-2">
                          Need help with this step?
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          );
        })}
      </div>
      {mode === "preview" && (
        <Link href="/portal/checklist" className={`${btnPrimary} mt-4`}>
          📜 {CHECKLIST.fullCta}
        </Link>
      )}
    </div>
  );
}
