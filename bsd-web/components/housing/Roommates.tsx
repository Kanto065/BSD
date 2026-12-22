"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import HubGate from "@/components/housing/HubGate";
import { btnOutline, btnPrimary, card, field, label } from "@/components/hub/ui";
import { ApiError } from "@/lib/admin-session";
import { districtLabel } from "@/lib/areas";
import { ROOMMATES, TRAITS, whatsappUrl, type Trait } from "@/lib/housing-api";
import { apiCall, type Member } from "@/lib/member-api";
import { ALL_DISTRICTS } from "@/lib/search-filters";
import { penceToPounds } from "@/lib/housing-tools";

// Roommate Matchmaker (Housing document 2.6). Members only. People see a first name, an area and preferences. WhatsApp
// numbers are shown to both sides only after a request is accepted.

type Mate = { id: string; firstName: string; traits: Trait[]; district: string; budgetPcmPence: number | null; moveIn: string | null; about: string; shared: number; sameArea: boolean };
type Ask = { id: string; body: string; status: "PENDING" | "APPROVED" | "DECLINED"; createdAt: string; firstName: string; district: string; traits: Trait[]; whatsapp: string | null };
type Profile = { traits: Trait[]; district: string; budgetPcmPence: number | null; moveIn: string | null; about: string; whatsapp: string; active: boolean };
type Mine = { profile: Profile | null; received: Ask[]; sent: Ask[] };

const KEYS = Object.keys(TRAITS) as Trait[];
const chip = (on: boolean) => `press min-h-12 rounded-full border px-4 text-sm font-semibold ${on ? "border-navy-shell bg-navy-shell text-white" : "border-slate-300 bg-white text-navy-shell hover:border-top-bar"}`;
const message = (e: unknown) => (e instanceof ApiError ? Object.values(e.fieldErrors)[0] ?? e.message : "Something went wrong. Please try again.");
const names = (t: Trait[]) => t.map((k) => TRAITS[k]).join(", ");

export default function Roommates({ apiBase, initialTrait }: { apiBase: string; initialTrait?: Trait }) {
  return <HubGate apiBase={apiBase} title="Sign in to find a roommate">{(member) => <Inner apiBase={apiBase} member={member} initialTrait={initialTrait} />}</HubGate>;
}

function Inner({ apiBase, member, initialTrait }: { apiBase: string; member: Member; initialTrait?: Trait }) {
  const [trait, setTrait] = useState<Trait | "">(initialTrait ?? "");
  const [district, setDistrict] = useState("");
  const [items, setItems] = useState<Mate[] | null>(null);
  const [mine, setMine] = useState<Mine | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams({ ...(trait ? { trait } : {}), ...(district ? { district } : {}) });
    Promise.all([apiCall<{ items: Mate[] }>(apiBase, `housing/roommates?${qs}`), apiCall<Mine>(apiBase, "housing/roommates/me")])
      .then(([a, b]) => { setItems(a.items); setMine(b); setError(""); })
      .catch((e) => setError(message(e)));
  }, [apiBase, trait, district]);
  useEffect(load, [load]);

  if (error && !mine) return <p role="alert" className="text-red-700">{error}</p>;
  if (!mine || !items) return <div aria-busy="true" className="h-48 rounded-2xl bg-slate-200/60 motion-safe:animate-pulse" />;

  return (
    <div className="space-y-8">
      {editing ? (
        <ProfileForm apiBase={apiBase} member={member} profile={mine.profile} onDone={() => { setEditing(false); load(); }} />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setEditing(true)} className={mine.profile ? btnOutline : btnPrimary}>{mine.profile ? "Edit My Roommate Profile" : ROOMMATES.create}</button>
          {mine.profile && !mine.profile.active && <p className="text-sm font-semibold text-amber-900">Your profile is hidden.</p>}
        </div>
      )}

      {(mine.received.length > 0 || mine.sent.length > 0) && (
        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-navy-shell">Requests</h2>
          {mine.received.map((r) => <AskRow key={r.id} r={r} apiBase={apiBase} received onChanged={load} />)}
          {mine.sent.map((r) => <AskRow key={r.id} r={r} apiBase={apiBase} onChanged={load} />)}
        </section>
      )}

      <section>
        <h2 className="font-heading text-xl font-bold text-navy-shell">People looking for a home</h2>
        <div role="group" aria-label="Lifestyle filters" className="mt-3 flex flex-wrap gap-2">
          {KEYS.map((k) => <button key={k} type="button" aria-pressed={trait === k} onClick={() => setTrait(trait === k ? "" : k)} className={chip(trait === k)}>{TRAITS[k]}</button>)}
        </div>
        <label className={`mt-3 max-w-xs ${label}`}>Postcode sector
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className={field}><option value="">All SA1-SA34</option>{ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
        </label>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <div aria-live="polite" className="mt-4">
          {items.length === 0 ? <p className={card}>Nobody matches yet. {mine.profile ? "People can find your profile here." : "Create your profile so others can find you."}</p> : (
            <ul role="list" className="grid gap-4 sm:grid-cols-2">{items.map((m) => <MateCard key={m.id} m={m} apiBase={apiBase} asked={() => load()} needProfile={!mine.profile} onNeedProfile={() => { setEditing(true); window.scrollTo({ top: 0 }); }} />)}</ul>
          )}
        </div>
      </section>
    </div>
  );
}

function MateCard({ m, apiBase, asked, needProfile, onNeedProfile }: { m: Mate; apiBase: string; asked: () => void; needProfile: boolean; onNeedProfile: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("Hello, I am looking for a home too. Would you like to talk?");
  const [note, setNote] = useState("");
  return (
    <li className={`${card} flex flex-col`}>
      <p className="font-heading text-lg font-bold text-navy-shell">{m.firstName}</p>
      <p className="text-sm text-slate-700">{districtLabel(m.district)}{m.budgetPcmPence !== null && `, up to ${penceToPounds(m.budgetPcmPence)} a month`}{m.moveIn && `, from ${new Date(m.moveIn).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`}</p>
      {m.traits.length > 0 && <p className="mt-2 text-sm font-semibold text-slate-900">{names(m.traits)}</p>}
      {(m.shared > 0 || m.sameArea) && <p className="mt-1 text-sm text-teal-800">{[m.shared > 0 && `${m.shared} ${m.shared === 1 ? "preference" : "preferences"} in common`, m.sameArea && "same area"].filter(Boolean).join(", ")}</p>}
      <p className="mt-2 flex-1 whitespace-pre-line text-slate-800">{m.about}</p>
      {open ? (
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); apiCall(apiBase, `housing/roommates/${m.id}/requests`, { body: { body: text } }).then(() => { setOpen(false); setNote("Request sent."); asked(); }).catch((err) => setNote(message(err))); }}>
          <label className={label}>Your message<textarea rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className={`${field} py-2`} /></label>
          <button type="submit" className={btnPrimary}>Send request</button>
        </form>
      ) : <button type="button" onClick={() => (needProfile ? onNeedProfile() : setOpen(true))} className={`${btnOutline} mt-3`}>{needProfile ? "Create a profile to ask" : "Ask to connect"}</button>}
      <p role="status" className="mt-2 text-sm text-slate-800 empty:hidden">{note}</p>
    </li>
  );
}

function AskRow({ r, apiBase, received = false, onChanged }: { r: Ask; apiBase: string; received?: boolean; onChanged: () => void }) {
  const [note, setNote] = useState("");
  const decide = (decision: "approve" | "decline") => apiCall(apiBase, `housing/roommates/requests/${r.id}/decide`, { body: { decision } }).then(onChanged).catch((e) => setNote(message(e)));
  const chat = whatsappUrl(r.whatsapp, `Hello ${r.firstName}, we matched on BayConnect Housing.`);
  return (
    <div className={card}>
      <p className="font-semibold text-navy-shell">{received ? `${r.firstName} asked you` : `You asked ${r.firstName}`} <span className="font-normal text-slate-700">({districtLabel(r.district)})</span></p>
      <p className="mt-1 whitespace-pre-line text-slate-800">{r.body}</p>
      {r.traits.length > 0 && <p className="mt-1 text-sm text-slate-700">{names(r.traits)}</p>}
      {r.status === "PENDING" && received && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void decide("approve")} className={btnPrimary}>Accept and share WhatsApp</button>
          <button type="button" onClick={() => void decide("decline")} className={btnOutline}>Decline</button>
        </div>
      )}
      {r.status === "PENDING" && !received && <p className="mt-2 text-sm text-slate-700">Waiting for an answer.</p>}
      {r.status === "DECLINED" && <p className="mt-2 text-sm text-slate-700">Declined.</p>}
      {chat && <a href={chat} target="_blank" rel="noopener noreferrer" className="press mt-3 inline-flex min-h-12 items-center gap-2 rounded-full bg-green-700 px-5 font-semibold text-white hover:bg-green-800"><MessageCircle className="h-5 w-5" aria-hidden="true" />Chat via WhatsApp</a>}
      <p role="alert" className="mt-2 text-sm text-red-700 empty:hidden">{note}</p>
    </div>
  );
}

function ProfileForm({ apiBase, member, profile, onDone }: { apiBase: string; member: Member; profile: Profile | null; onDone: () => void }) {
  const [v, setV] = useState({
    traits: profile?.traits ?? [], district: profile?.district ?? (member.postcode ?? "").trim().toUpperCase().split(/\s+/)[0] ?? "", budget: profile?.budgetPcmPence ? String(profile.budgetPcmPence / 100) : "",
    moveIn: profile?.moveIn?.slice(0, 10) ?? "", about: profile?.about ?? "", whatsapp: profile?.whatsapp ?? member.phone ?? "", active: profile?.active ?? true,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try { await fn(); onDone(); } catch (e) { setError(message(e)); setBusy(false); }
  };
  return (
    <form
      className={`${card} space-y-4`}
      onSubmit={(e) => {
        e.preventDefault();
        const budget = v.budget.trim();
        if (budget && !/^\d{2,4}$/.test(budget)) return setError("Enter the budget in whole pounds, for example 450.");
        void run(() => apiCall(apiBase, "housing/roommates/me", { method: "PUT", body: { traits: v.traits, district: v.district, budgetPcm: budget ? Number(budget) : null, moveIn: v.moveIn || null, about: v.about, whatsapp: v.whatsapp, active: v.active } }));
      }}
    >
      <h2 className="font-heading text-xl font-bold text-navy-shell">{ROOMMATES.create}</h2>
      <fieldset>
        <legend className={label}>What matters to you at home</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {KEYS.map((k) => <button key={k} type="button" aria-pressed={v.traits.includes(k)} onClick={() => setV({ ...v, traits: v.traits.includes(k) ? v.traits.filter((t) => t !== k) : [...v.traits, k] })} className={chip(v.traits.includes(k))}>{TRAITS[k]}</button>)}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>Postcode sector<select value={v.district} onChange={(e) => setV({ ...v, district: e.target.value })} className={field}><option value="">Choose</option>{ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
        <label className={label}>Budget a month, pounds (optional)<input inputMode="numeric" value={v.budget} onChange={(e) => setV({ ...v, budget: e.target.value })} className={field} /></label>
        <label className={label}>Move in from (optional)<input type="date" value={v.moveIn} onChange={(e) => setV({ ...v, moveIn: e.target.value })} className={field} /></label>
      </div>
      <label className={label}>About you<textarea rows={4} maxLength={500} value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} className={`${field} py-2`} /></label>
      <label className={label}>WhatsApp number (shown only to people you accept)<input type="tel" value={v.whatsapp} onChange={(e) => setV({ ...v, whatsapp: e.target.value })} className={field} /></label>
      <label className="flex min-h-12 items-center gap-3 font-semibold text-slate-900"><input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} className="h-6 w-6" />Show my profile to other members</label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? "Saving..." : "Save profile"}</button>
        <button type="button" onClick={onDone} className={btnOutline}>Cancel</button>
        {profile && <button type="button" disabled={busy} onClick={() => { if (window.confirm("Delete your roommate profile and its requests?")) void run(() => apiCall(apiBase, "housing/roommates/me", { method: "DELETE" })); }} className="press min-h-12 px-3 font-semibold text-red-800 underline">Delete profile</button>}
      </div>
    </form>
  );
}
