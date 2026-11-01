"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/housing/HubGate";
import ListingCard from "@/components/housing/ListingCard";
import { AntiScamBanner, RequestContact } from "@/components/housing/ListingActions";
import { apiCall } from "@/lib/member-api";
import { rentLabel, savedHousing, type HousingItem, type HousingMsg, type OwnHousing } from "@/lib/housing-api";

// Owner and tenant dashboard for Housing: own listings, secure messages received (approve or decline contact requests),
// messages sent, and saved listings. Nothing is realtime: the page loads the current state.

const btn = "press touch-manipulation inline-flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-semibold";
const outline = `${btn} border border-slate-300 bg-white text-navy-shell hover:border-top-bar`;
const solid = `${btn} bg-top-bar text-white hover:bg-navy-shell`;
const TABS = ["My listings", "Received", "Sent", "Saved"] as const;
const STATUS: Record<string, string> = { PENDING: "Waiting for review", ACTIVE: "Live", LET: "Let", ARCHIVED: "Archived", REMOVED: "Removed" };

export default function MyHousing({ apiBase }: { apiBase: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("My listings");
  return (
    <HubGate apiBase={apiBase} title="Sign in to see your housing listings and messages">
      {() => (
        <div className="space-y-4">
          <div role="tablist" aria-label="My Housing" className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-12 rounded-full px-4 text-sm font-semibold ${tab === t ? "bg-navy-shell text-white" : "bg-white text-slate-800 ring-1 ring-slate-300"}`}>{t}</button>
            ))}
          </div>
          {tab === "My listings" && <Mine apiBase={apiBase} />}
          {tab === "Received" && <Received apiBase={apiBase} />}
          {tab === "Sent" && <Sent apiBase={apiBase} />}
          {tab === "Saved" && <Saved apiBase={apiBase} />}
        </div>
      )}
    </HubGate>
  );
}

function useLoad<T>(apiBase: string, path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(() => { apiCall<T>(apiBase, path).then((d) => { setData(d); setError(false); }).catch(() => setError(true)); }, [apiBase, path]);
  useEffect(load, [load]);
  return { data, error, load };
}

function Mine({ apiBase }: { apiBase: string }) {
  const { data, error, load } = useLoad<{ items: OwnHousing[] }>(apiBase, "housing/mine");
  const [note, setNote] = useState("");
  async function act(id: string, what: "let" | "archive" | "relist" | "delete") {
    try {
      if (what === "delete") { if (!window.confirm("Delete this listing and its photos?")) return; await apiCall(apiBase, `housing/listings/${id}`, { method: "DELETE" }); }
      else await apiCall(apiBase, `housing/listings/${id}/${what}`, { method: "POST", body: {} });
      setNote(""); load();
    } catch (e) { setNote(e instanceof Error ? e.message : "Could not do that."); }
  }
  if (error) return <p role="alert" className="text-red-700">Could not load your listings.</p>;
  if (!data) return <p aria-busy="true">Loading...</p>;
  if (!data.items.length) return <p className="text-slate-800">You have no housing listings yet. <Link href="/housing/post" className="font-semibold underline">Post a room or sublet free</Link>.</p>;
  return (
    <div className="space-y-3">
      <p role="status" className="text-sm text-red-700">{note}</p>
      {data.items.map((l) => (
        <article key={l.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-navy-shell">{l.title}</h3>
          <p className="text-sm text-slate-700">{STATUS[l.status] ?? l.status} · {rentLabel(l)} · {l.postcode}</p>
          {l.removalReason && <p className="mt-1 text-sm text-red-700">Reason: {l.removalReason}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {["ACTIVE", "LET"].includes(l.status) && <Link href={`/housing/listing/${l.slug}`} className={outline}>View</Link>}
            {l.status === "ACTIVE" && <button type="button" className={outline} onClick={() => act(l.id, "let")}>Mark as let</button>}
            {["ACTIVE", "LET"].includes(l.status) && <button type="button" className={outline} onClick={() => act(l.id, "archive")}>Archive</button>}
            {["ACTIVE", "LET", "ARCHIVED"].includes(l.status) && <button type="button" className={outline} onClick={() => act(l.id, "relist")}>Relist</button>}
            <button type="button" className={outline} onClick={() => act(l.id, "delete")}>Delete</button>
          </div>
        </article>
      ))}
    </div>
  );
}

function Received({ apiBase }: { apiBase: string }) {
  const { data, error, load } = useLoad<{ items: HousingMsg[] }>(apiBase, "housing/messages/received");
  const [reply, setReply] = useState<Record<string, string>>({});
  async function decide(id: string, decision?: "approve" | "decline") {
    const text = reply[id]?.trim();
    await apiCall(apiBase, `housing/messages/${id}/decide`, { method: "POST", body: { ...(decision ? { decision } : {}), ...(text ? { reply: text } : {}) } }).catch(() => undefined);
    load();
  }
  if (error) return <p role="alert" className="text-red-700">Could not load your messages.</p>;
  if (!data) return <p aria-busy="true">Loading...</p>;
  if (!data.items.length) return <p className="text-slate-800">No messages yet.</p>;
  return (
    <div className="space-y-3">
      <AntiScamBanner />
      {data.items.map((m) => (
        <article key={m.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-amber-800">{m.kind === "CONTACT_REQUEST" ? "Contact request" : "Message"} about {m.listing.title}</p>
          <p className="mt-1 text-sm text-slate-900"><span className="font-semibold">{m.from?.name}:</span> {m.body}</p>
          {m.reply && <p className="mt-1 text-sm text-slate-700">Your reply: {m.reply}</p>}
          {m.kind === "CONTACT_REQUEST" && <p className="mt-1 text-sm font-semibold">{m.status === "PENDING" ? "Waiting for your decision" : m.status === "APPROVED" ? "You approved this request" : "You declined this request"}</p>}
          <label className="mt-2 block text-sm font-semibold" htmlFor={`r-${m.id}`}>Reply (optional)</label>
          <textarea id={`r-${m.id}`} rows={2} maxLength={1000} value={reply[m.id] ?? ""} onChange={(e) => setReply({ ...reply, [m.id]: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base" />
          <div className="mt-2 flex flex-wrap gap-2">
            {m.kind === "CONTACT_REQUEST" && m.status === "PENDING" && (
              <>
                <button type="button" className={solid} onClick={() => decide(m.id, "approve")}>Approve</button>
                <button type="button" className={outline} onClick={() => decide(m.id, "decline")}>Decline</button>
              </>
            )}
            <button type="button" className={outline} onClick={() => decide(m.id)}>Send reply</button>
          </div>
        </article>
      ))}
    </div>
  );
}

function Sent({ apiBase }: { apiBase: string }) {
  const { data, error } = useLoad<{ items: HousingMsg[] }>(apiBase, "housing/messages/sent");
  if (error) return <p role="alert" className="text-red-700">Could not load your messages.</p>;
  if (!data) return <p aria-busy="true">Loading...</p>;
  if (!data.items.length) return <p className="text-slate-800">You have not written to any host yet.</p>;
  return (
    <div className="space-y-3">
      {data.items.map((m) => (
        <article key={m.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-amber-800">{m.kind === "CONTACT_REQUEST" ? "Contact request" : "Message"} · {m.listing.title}</p>
          <p className="mt-1 text-sm text-slate-900">{m.body}</p>
          {m.reply && <p className="mt-1 text-sm text-slate-800">Host reply: {m.reply}</p>}
          {m.kind === "CONTACT_REQUEST" && (
            <p className="mt-1 text-sm font-semibold">{m.status === "PENDING" ? "Waiting for the host" : m.status === "APPROVED" ? "Approved by the host" : "Declined by the host"}</p>
          )}
          {m.kind === "CONTACT_REQUEST" && m.status === "APPROVED" && <div className="mt-2"><RequestContact apiBase={apiBase} id={m.id} /></div>}
        </article>
      ))}
    </div>
  );
}

function Saved({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<(HousingItem & { id: string })[] | null>(null);
  useEffect(() => { savedHousing(apiBase).then((r) => setItems(r.items)).catch(() => setItems([])); }, [apiBase]);
  if (!items) return <p aria-busy="true">Loading...</p>;
  if (!items.length) return <p className="text-slate-800">No saved listings.</p>;
  return <ul role="list" className="grid gap-3 sm:grid-cols-2">{items.map((i) => <ListingCard key={i.slug} item={i} />)}</ul>;
}
