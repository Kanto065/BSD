"use client";

import { useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, buttonClass, inputClass, useAdminData } from "@/components/admin/ui";

// MOD-004 checklist editor. Days 1 to 3 come from the client document. Days 4 to 30 are added here.
// Turning an item off hides it but keeps members' ticks. Deleting removes it and their ticks.

type Item = { id: string; day: number; sortOrder: number; title: string; titleBn: string | null; detail: string | null; active: boolean };
const input = inputClass.replace("text-sm", "text-base sm:text-sm") + " min-h-11";

export default function PortalChecklistPage() {
  const { api, admin } = useSession();
  const allowed = atLeast(admin?.role, "ADMIN");
  const { data, error, reload } = useAdminData<{ items: Item[] }>(allowed ? "/portal/checklist" : null);
  const [day, setDay] = useState(4);
  const [title, setTitle] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [detail, setDetail] = useState("");
  const [err, setErr] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!allowed) return <Card>You do not have permission to see this page.</Card>;

  const run = async (fn: () => Promise<unknown>) => {
    setErr(null);
    setFieldErrors({});
    try {
      await fn();
      await reload();
      return true;
    } catch (e) {
      setErr(e);
      setFieldErrors((e as { fieldErrors?: Record<string, string> }).fieldErrors ?? {});
      return false;
    }
  };

  const add = async () => {
    const ok = await run(() => api("/portal/checklist", { method: "POST", body: { day, title, titleBn, detail } }));
    if (ok) {
      setTitle("");
      setTitleBn("");
      setDetail("");
    }
  };

  const days = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div>
      <PageTitle sub="The 30 day settlement checklist. Days 1 to 3 are from the client. Add the other days here.">Portal checklist</PageTitle>
      <ErrorNote error={error ?? err} />
      <Card title="Add an item">
        <div className="grid gap-3 sm:grid-cols-[6rem_1fr]">
          <div>
            <label htmlFor="c-day" className="text-sm font-semibold text-slate-800">Day</label>
            <input id="c-day" type="number" min={1} max={30} value={day} onChange={(e) => setDay(Number(e.target.value))} className={input} />
          </div>
          <div>
            <label htmlFor="c-title" className="text-sm font-semibold text-slate-800">Item (English)</label>
            <input id="c-title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} className={input} />
            {fieldErrors.title && <p role="alert" className="text-sm text-red-700">{fieldErrors.title}</p>}
            {fieldErrors.day && <p role="alert" className="text-sm text-red-700">{fieldErrors.day}</p>}
          </div>
          <div className="sm:col-start-2">
            <label htmlFor="c-bn" className="text-sm font-semibold text-slate-800">Item (Bangla, optional)</label>
            <input id="c-bn" value={titleBn} maxLength={200} onChange={(e) => setTitleBn(e.target.value)} className={input} />
          </div>
          <div className="sm:col-start-2">
            <label htmlFor="c-detail" className="text-sm font-semibold text-slate-800">Detail (optional)</label>
            <input id="c-detail" value={detail} maxLength={1000} onChange={(e) => setDetail(e.target.value)} className={input} />
          </div>
        </div>
        <button type="button" onClick={() => void add()} className={`${buttonClass} mt-3 min-h-11 bg-brand-navy text-white`}>Add item</button>
      </Card>

      <div className="mt-4 space-y-3">
        {days.map((d) => {
          const list = data?.items.filter((i) => i.day === d) ?? [];
          return (
            <Card key={d} title={`Day ${d}`}>
              {list.length === 0 && <p className="text-sm text-slate-600">No items yet.</p>}
              <ul role="list" className="divide-y divide-slate-100">
                {list.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className={`min-w-0 break-words ${i.active ? "text-slate-900" : "text-slate-500 line-through"}`}>{i.title}</span>
                    <span className="flex gap-2">
                      <button type="button" onClick={() => void run(() => api(`/portal/checklist/${i.id}`, { method: "PATCH", body: { active: !i.active } }))} className={`${buttonClass} min-h-11 border border-slate-300 bg-white text-brand-navy`}>
                        {i.active ? "Turn off" : "Turn on"}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.confirm("Delete this item and every member's tick on it?") && void run(() => api(`/portal/checklist/${i.id}`, { method: "DELETE" }))}
                        className={`${buttonClass} min-h-11 border border-red-300 bg-white text-red-800`}
                      >
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
