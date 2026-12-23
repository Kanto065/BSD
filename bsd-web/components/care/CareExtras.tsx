"use client";

import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/hub/HubGate";
import Swipe from "@/components/hub/Swipe";
import { LISTENING, SPONSOR } from "@/lib/care";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { GRATITUDE, categoryLabel, type CareJobView, type GratitudeItem, type PackView } from "@/lib/care-extras";

const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";
const btn = "press min-h-12 rounded-full bg-impact-teal px-6 font-semibold text-white hover:bg-teal-800 disabled:opacity-60";
const ghost = "press min-h-12 rounded-full border border-slate-300 px-5 text-sm font-semibold text-navy-shell hover:bg-slate-50";
const errText = (e: unknown) => (e instanceof ApiError ? `${e.message} ${Object.values(e.fieldErrors).join(" ")}` : "Something went wrong.");

// ---- gratitude wall: three columns on a wide screen, a gentle swipe row on a phone ----

const CHIP: [RegExp, string][] = [[/student/i, "bg-sky-100 text-sky-900"], [/famil/i, "bg-emerald-100 text-emerald-900"], [/newcomer/i, "bg-amber-100 text-amber-950"]];
const chipOf = (badge: string | null) => CHIP.find(([re]) => re.test(badge ?? ""))?.[1] ?? "bg-slate-100 text-slate-900";

export function GratitudeWall({ items, apiBase }: { items: GratitudeItem[]; apiBase: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-teal-900">{GRATITUDE.badge}</p>
      {items.length > 0 ? (
        <Swipe cols="md:grid-cols-3" auto>
          {items.map((n) => (
            <li key={n.id}>
              <figure className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5">
                <blockquote className="flex-1 text-slate-800">&ldquo;{n.message}&rdquo;</blockquote>
                <figcaption className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                  {n.badge && <span className={`rounded-full px-3 py-1 font-semibold ${chipOf(n.badge)}`}>{n.badge}</span>}
                  {n.packageName && <span>Package: {categoryLabel(n.packageName)}</span>}
                </figcaption>
              </figure>
            </li>
          ))}
        </Swipe>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">Thank you notes will appear here once they have been checked.</p>
      )}
      <button type="button" className={`${ghost} mt-3`} aria-expanded={open} onClick={() => setOpen(!open)}>{GRATITUDE.cta}</button>
      {open && <NoteForm apiBase={apiBase} />}
    </div>
  );
}

function NoteForm({ apiBase }: { apiBase: string }) {
  const [f, setF] = useState({ message: "", recipient: "STUDENT", sector: "", category: "" });
  const [msg, setMsg] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiCall(apiBase, "care/gratitude", { body: { message: f.message, recipient: f.recipient, sector: f.sector, ...(f.category ? { category: f.category } : {}) } });
      setF({ ...f, message: "" });
      setMsg(GRATITUDE.thanks);
    } catch (err) {
      setMsg(errText(err));
    }
  }
  return (
    <form onSubmit={send} className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-700">{GRATITUDE.formNote}</p>
      <label className="block text-sm font-semibold">Your note (3 to 4 lines, no names or numbers)<textarea className={field} rows={4} maxLength={300} minLength={20} required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">I am a<select className={field} value={f.recipient} onChange={(e) => setF({ ...f, recipient: e.target.value })}><option value="STUDENT">Student</option><option value="FAMILY">Resident family</option><option value="NEWCOMER">Newcomer household</option><option value="SPONSOR">Community member or sponsor</option></select></label>
        <label className="text-sm font-semibold">Postcode area<input className={field} required maxLength={5} placeholder="SA1" value={f.sector} onChange={(e) => setF({ ...f, sector: e.target.value.toUpperCase() })} /></label>
      </div>
      <button type="submit" className={btn}>Send anonymously</button>
      {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
    </form>
  );
}

// ---- sponsorship ----

export function SponsorPacks({ apiBase, packs }: { apiBase: string; packs: PackView[] }) {
  const [packId, setPackId] = useState(packs[0]?.id ?? "");
  return (
    <div>
      <Swipe cols="sm:grid-cols-2">
        {packs.map((p) => (
          <li key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-heading text-lg font-bold text-navy-shell">{p.title}</h3>
            <p className="mt-1 text-xl font-bold text-teal-800">£{(p.pricePence / 100).toFixed(2)} <span className="text-sm font-normal text-slate-700">/ Package</span></p>
            <p className="text-sm text-slate-700">{SPONSOR.packs.find((x) => x.category === p.category)?.line}</p>
            <p className="text-sm text-slate-700">{p.funded} of {p.target} funded</p>
            <button type="button" className={`${btn} mt-3`} onClick={() => { setPackId(p.id); document.getElementById("pledge")?.scrollIntoView({ block: "center" }); }}>Sponsor Pack</button>
          </li>
        ))}
      </Swipe>
      <h3 id="pledge" className="mt-6 font-heading text-lg font-bold text-navy-shell">Pledge a pack</h3>
      <HubGate apiBase={apiBase} title="Sign in to pledge a pack" folded>{() => <Pledge apiBase={apiBase} packs={packs} packId={packId} setPackId={setPackId} />}</HubGate>
    </div>
  );
}

function Pledge({ apiBase, packs, packId, setPackId }: { apiBase: string; packs: PackView[]; packId: string; setPackId: (id: string) => void }) {
  const [qty, setQty] = useState("1");
  const [msg, setMsg] = useState("");
  const [mine, setMine] = useState<{ id: string; quantity: number; confirmed: boolean; pack: { title: string } }[]>([]);
  const load = useCallback(() => apiCall<{ items: typeof mine }>(apiBase, "care/pledges/mine").then((r) => setMine(r.items)).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiCall(apiBase, "care/pledges", { body: { packId, quantity: Number(qty) } });
      setMsg("Thank you. We will email you to explain how to give. No payment is taken on this website.");
      await load();
    } catch (err) {
      setMsg(errText(err));
    }
  }
  return (
    <div className="mt-2 space-y-3">
      <form onSubmit={send} className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Pack<select className={field} value={packId} onChange={(e) => setPackId(e.target.value)}>{packs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        <label className="text-sm font-semibold">How many<input className={field} type="number" min={1} max={20} value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        <div className="col-span-2"><button type="submit" className={btn}>Pledge</button></div>
      </form>
      {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
      <ul className="text-sm text-slate-800">{mine.map((m) => <li key={m.id}>{m.quantity} x {m.pack.title}: {m.confirmed ? "received, thank you" : "waiting for our confirmation"}</li>)}</ul>
    </div>
  );
}

// ---- listening chat ----

/** Asks for a chat. No reason is asked for, because none is needed to call someone back. */
export function ListeningChat({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to request a listening chat" folded>{(m) => <Listening apiBase={apiBase} email={m.email} />}</HubGate>;
}

function Listening({ apiBase, email }: { apiBase: string; email: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ language: "English", bestTime: "Morning" });
  const [msg, setMsg] = useState("");
  useEffect(() => void apiCall<{ open: boolean }>(apiBase, "care/listening").then((r) => setOpen(r.open)).catch(() => undefined), [apiBase]);
  const run = (fn: () => Promise<unknown>, next: boolean) => fn().then(() => { setOpen(next); setMsg(""); }).catch((e) => setMsg(errText(e)));
  if (open) {
    return (
      <div role="status">
        <p className="font-semibold text-teal-900">Your request is with our Safeguarding Lead. We will write to {email}.</p>
        <button type="button" className={`${ghost} mt-3`} onClick={() => void run(() => apiCall(apiBase, "care/listening", { method: "DELETE" }), false)}>Cancel my request</button>
      </div>
    );
  }
  return (
    <form className="grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(() => apiCall(apiBase, "care/listening", { body: f }), true); }}>
      <label className="text-sm font-semibold">Language<select className={field} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>{LISTENING.languages.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label className="text-sm font-semibold">Best time<select className={field} value={f.bestTime} onChange={(e) => setF({ ...f, bestTime: e.target.value })}>{LISTENING.times.map((x) => <option key={x}>{x}</option>)}</select></label>
      <p className="text-sm text-slate-700 sm:col-span-2">You do not need to say why. If you need to talk right now, call Samaritans free on <a className="font-semibold text-top-bar underline" href="tel:116123">116 123</a>.</p>
      <div className="sm:col-span-2"><button type="submit" className={btn}>Request Listening Chat</button></div>
      {msg && <p role="alert" className="text-sm font-semibold text-red-800 sm:col-span-2">{msg}</p>}
    </form>
  );
}

// ---- C4 volunteer delivery jobs ----

/** "1 h 12 min left", updated twice a minute. */
function TimeLeft({ end }: { end: string }) {
  const [now, setNow] = useState(() => Date.now()); // the jobs load in the browser, so the server never renders this
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const min = Math.ceil((new Date(end).getTime() - now) / 60_000);
  return <span className="font-semibold">{min <= 0 ? "closed" : min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min left` : `${min} min left`}</span>;
}

export function VolunteerJobs({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to see your delivery jobs">{() => <Jobs apiBase={apiBase} />}</HubGate>;
}

function Jobs({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<CareJobView[] | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    try {
      setItems((await apiCall<{ items: CareJobView[] }>(apiBase, "volunteer/care-jobs")).items);
    } catch (e) {
      setItems([]);
      setMsg(errText(e));
    }
  }, [apiBase]);
  useEffect(() => { void load(); }, [load]);

  async function proof(id: string, file: File) {
    const fd = new FormData();
    fd.set("images", file);
    const res = await fetch(`${apiBase}/volunteer/care-jobs/${id}/proof`, { method: "POST", credentials: "include", body: fd });
    setMsg(res.ok ? "Photo saved." : ((await res.json().catch(() => ({}))).error ?? "Could not save the photo."));
    await load();
  }
  async function delivered(id: string) {
    if (!window.confirm("Mark as delivered? The address pin disappears from your phone within 15 minutes.")) return;
    try {
      await apiCall(apiBase, `volunteer/care-jobs/${id}/delivered`, { method: "POST" });
      setMsg("Thank you. Delivery recorded.");
    } catch (e) {
      setMsg(errText(e));
    }
    await load();
  }

  if (!items) return <div aria-busy="true" className="h-32 rounded-2xl bg-slate-200/60" />;
  return (
    <div className="space-y-4">
      {msg && <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium text-slate-900">{msg}</p>}
      {items.map((j) => (
        <section key={j.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-lg font-bold text-navy-shell">Blind Delivery Ticket {j.ticket} <span className="text-sm font-semibold text-teal-800">{j.status === "DELIVERED" ? "Delivered" : "In progress"}</span></p>
          <p>Category: {categoryLabel(j.category)} · Zone: {j.area} ({j.zone})</p>
          <p>Recipient: {j.recipient}</p>
          <p>Contact: {j.contact ?? "removed"} (masked)</p>
          {j.dietary.length > 0 && <p>Notes: {j.dietary.join(", ")}. Leave package at door.</p>}
          {j.windowEnd && <p>Delivery window closes: {new Date(j.windowEnd).toLocaleString("en-GB")} {j.status !== "DELIVERED" && <>(<TimeLeft end={j.windowEnd} />)</>}</p>}
          {j.pin ? <div className="mt-2 flex flex-wrap gap-2"><a className="press inline-flex min-h-12 items-center rounded-full border-2 border-top-bar px-5 font-semibold text-top-bar" href={`https://www.google.com/maps/search/?api=1&query=${j.pin.lat},${j.pin.lng}`} target="_blank" rel="noopener noreferrer">Open Navigation in Google Maps</a><a className="press inline-flex min-h-12 items-center rounded-full border-2 border-top-bar px-5 font-semibold text-top-bar" href={`https://waze.com/ul?ll=${j.pin.lat},${j.pin.lng}&navigate=yes`} target="_blank" rel="noopener noreferrer">Open in Waze</a></div> : <p className="text-sm text-slate-700">The map pin shows only during the delivery window.</p>}
          {j.status !== "DELIVERED" && (
            <div className="mt-3 space-y-2">
              <label className="block text-sm font-semibold">Proof photo of the bag at the door (no faces or numbers)<input className={field} type="file" accept="image/*" capture="environment" onChange={(e) => e.target.files?.[0] && void proof(j.id, e.target.files[0])} /></label>
              {j.hasProof && <p className="text-sm text-green-800">Photo saved.</p>}
              <button type="button" className={btn} onClick={() => delivered(j.id)}>Mark as Delivered</button>
            </div>
          )}
        </section>
      ))}
      {items.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No delivery jobs assigned to you right now. Jobs are for verified BayConnect volunteers.</p>}
    </div>
  );
}
