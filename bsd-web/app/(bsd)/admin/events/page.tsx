"use client";

import { useState } from "react";
import { useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, buttonClass, fmtDate, useAdminData } from "@/components/admin/ui";

// BayConnect Events approval queue (MOD-008). The API is bsd-api events.admin.ts. Every decision is audited.

type Item = {
  id: string; ref: string; title: string; description: string; category: string; status: string; startsAt: string; venueName: string; postcode: string; capacity: number;
  organiserName: string; organiserWhatsapp: string; decisionReason: string | null; createdAt: string; thumbUrl: string | null;
  organiser: { id: string; name: string; email: string };
  ticketTypes: { kind: string; pricePence: number; discountPercent: number | null; quota: number }[];
  _count: { tickets: number };
};
type Paged = { items: Item[]; total: number; page: number; pageSize: number };

const FILTERS = ["pending", "published", "cancelled", "all"] as const;
const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;
const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;
/** Tells the sidebar badge to reload. */
const COUNTS_EVENT = "events-counts-changed";

export default function Page() {
  const { api } = useSession();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("pending");
  const [pageNo, setPageNo] = useState(1);
  const [actError, setActError] = useState<unknown>(null);
  const { data, error, reload } = useAdminData<Paged>(`/events/queue?filter=${filter}&page=${pageNo}`);

  async function act(id: string, name: string, body?: unknown) {
    try {
      await api(`/events/${id}/${name}`, { method: "POST", body: body ?? {} });
      setActError(null);
      await reload();
      window.dispatchEvent(new Event(COUNTS_EVENT));
    } catch (e) {
      setActError(e);
    }
  }
  const withReason = (id: string, name: string, ask: string) => {
    const reason = window.prompt(ask);
    if (reason) void act(id, name, { reason });
  };

  return (
    <div>
      <PageTitle sub="New events wait here until a moderator approves them. A declined or cancelled event shows the reason to its organiser.">Events</PageTitle>
      <p className="mb-4 text-sm"><a href="/admin/events/content" className="font-semibold text-brand-navy underline">Heritage, member voices and calendar</a></p>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f} type="button" onClick={() => { setFilter(f); setPageNo(1); }} className={pill(f === filter)}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
        ))}
      </div>
      <ErrorNote error={error ?? actError} />
      <div className="space-y-3">
        {data?.items.map((e) => (
          <Card key={e.id}>
            <p className="text-sm text-slate-600">{e.status} · {e.ref} · {e.category} · submitted {fmtDate(e.createdAt)}</p>
            <p className="mt-1 font-semibold text-brand-navy">{e.title}</p>
            <p className="text-sm text-slate-600">{fmtDate(e.startsAt)} · {e.venueName} ({e.postcode}) · capacity {e.capacity} · {e._count.tickets} tickets</p>
            <p className="text-sm text-slate-600">{e.organiser.name} · {e.organiser.email} · shown as {e.organiserName}, {e.organiserWhatsapp}</p>
            <p className="text-sm text-slate-600">Tickets: {e.ticketTypes.map((t) => `${t.kind} ${t.quota}${t.pricePence ? ` £${(t.pricePence / 100).toFixed(2)}` : ""}${t.discountPercent ? ` -${t.discountPercent}%` : ""}`).join(", ")}</p>
            {e.thumbUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={e.thumbUrl} alt="" className="mt-2 h-24 rounded-lg object-cover" />
            )}
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{e.description}</p>
            {e.decisionReason && <p className="mt-2 text-sm font-medium text-red-800">Reason: {e.decisionReason}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {e.status === "PENDING" && (
                <>
                  <button type="button" className={solid} onClick={() => void act(e.id, "approve")}>Approve</button>
                  <button type="button" className={ghost} onClick={() => withReason(e.id, "reject", "Reason shown to the organiser")}>Decline</button>
                </>
              )}
              {e.status === "PUBLISHED" && <button type="button" className={ghost} onClick={() => withReason(e.id, "cancel", "Why is this event being taken down? Shown to the organiser")}>Cancel event</button>}
            </div>
          </Card>
        ))}
        {data && data.items.length === 0 && <Card>Nothing here.</Card>}
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}
