"use client";

import { useCallback, useEffect, useState } from "react";
import Consents from "@/components/housing/Consents";
import HubGate from "@/components/housing/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { TOOLS_DISCLAIMER, consentErrors, consentText, heatingMonthly, penceToPounds, poundsToPence, EPC_RATINGS, type ConsentInput, type EpcSettingsView } from "@/lib/housing-tools";

const field = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";
const btn = "press min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell disabled:opacity-60";
const ghost = "press min-h-12 rounded-full border border-slate-300 px-5 text-sm font-semibold text-navy-shell hover:bg-slate-50";

// ---- HS3 Move-In Vault ----

type VaultRow = { id: string; label: string; photos: number };
type VaultDetail = { id: string; label: string; photos: { id: string; room: string; note: string | null; sha256: string; takenAt: string }[] };

export function Vault({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to open your Move-In Vault">{() => <VaultList apiBase={apiBase} />}</HubGate>;
}

function VaultList({ apiBase }: { apiBase: string }) {
  const [items, setItems] = useState<VaultRow[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => apiCall<{ items: VaultRow[] }>(apiBase, "housing/vaults").then((r) => setItems(r.items)).catch(() => undefined), [apiBase]);
  useEffect(() => { void load(); }, [load]);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await apiCall<{ id: string }>(apiBase, "housing/vaults", { body: { label } });
      setLabel("");
      await load();
      setOpen(r.id);
    } catch (err) {
      setMsg(err instanceof ApiError ? `${err.message} ${Object.values(err.fieldErrors).join(" ")}` : "Could not create the vault.");
    }
  }
  return (
    <div className="space-y-4">
      <p className="text-slate-800">Take dated photos of every room when you move in. They are stored privately, stamped with the date and only you can see them. Use them as evidence if there is a deposit dispute.</p>
      <form onSubmit={create} className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 text-sm font-semibold">New vault (the property)<input className={field} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="12 Uplands Road" required minLength={2} maxLength={80} /></label>
        <button type="submit" className={btn}>Create</button>
      </form>
      {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
      {items.map((v) => (
        <section key={v.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-navy-shell">{v.label} ({v.photos} photos)</h2>
            <button type="button" className={ghost} aria-expanded={open === v.id} onClick={() => setOpen(open === v.id ? null : v.id)}>{open === v.id ? "Close" : "Open"}</button>
          </div>
          {open === v.id && <VaultView apiBase={apiBase} id={v.id} onChange={load} onDeleted={() => { setOpen(null); void load(); }} />}
        </section>
      ))}
    </div>
  );
}

function Photo({ apiBase, id, alt }: { apiBase: string; id: string; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url = "";
    void fetch(`${apiBase}/housing/vault-photos/${id}/image`, { credentials: "include" }).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) { url = URL.createObjectURL(b); setSrc(url); } });
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [apiBase, id]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={alt} className="h-auto w-full rounded-lg" /> : <div aria-busy="true" className="h-32 rounded-lg bg-slate-200/60" />;
}

function VaultView({ apiBase, id, onChange, onDeleted }: { apiBase: string; id: string; onChange: () => void; onDeleted: () => void }) {
  const [v, setV] = useState<VaultDetail | null>(null);
  const [room, setRoom] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => apiCall<VaultDetail>(apiBase, `housing/vaults/${id}`).then(setV).catch(() => undefined), [apiBase, id]);
  useEffect(() => { void load(); }, [load]);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setMsg("");
    const fd = new FormData();
    fd.set("room", room);
    if (note) fd.set("note", note);
    fd.set("images", file);
    const res = await fetch(`${apiBase}/housing/vaults/${id}/photos`, { method: "POST", credentials: "include", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(`${data.error ?? "Could not save the photo."} ${Object.values(data.fieldErrors ?? {}).join(" ")}`);
    setFile(null);
    setNote("");
    await load();
    onChange();
  }
  async function del(path: string, done: () => void) {
    if (!window.confirm("Delete this for good?")) return;
    await apiCall(apiBase, path, { method: "DELETE" }).catch(() => undefined);
    done();
  }

  if (!v) return <div aria-busy="true" className="mt-3 h-24 rounded-lg bg-slate-200/60" />;
  return (
    <div className="mt-3 space-y-4">
      <form onSubmit={upload} className="space-y-2 rounded-xl bg-slate-50 p-3">
        <label className="block text-sm font-semibold">Room<input className={field} value={room} onChange={(e) => setRoom(e.target.value)} required maxLength={60} placeholder="Kitchen" /></label>
        <label className="block text-sm font-semibold">Note (optional)<input className={field} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Scratch on the worktop" /></label>
        <label className="block text-sm font-semibold">Photo<input className={field} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required /></label>
        <button type="submit" disabled={busy || !file} className={btn}>{busy ? "Saving..." : "Add photo"}</button>
        {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
      </form>
      <ul role="list" className="grid gap-3 sm:grid-cols-2">
        {v.photos.map((p) => (
          <li key={p.id} className="rounded-xl border border-slate-200 p-2">
            <Photo apiBase={apiBase} id={p.id} alt={`${p.room} on ${new Date(p.takenAt).toLocaleDateString("en-GB")}`} />
            <p className="mt-1 text-sm font-semibold text-navy-shell">{p.room}</p>
            <p className="text-xs text-slate-700">{new Date(p.takenAt).toLocaleString("en-GB")} · fingerprint {p.sha256.slice(0, 12)}</p>
            {p.note && <p className="text-sm text-slate-800">{p.note}</p>}
            <button type="button" className={`${ghost} mt-1`} onClick={() => del(`housing/vault-photos/${p.id}`, load)}>Delete photo</button>
          </li>
        ))}
      </ul>
      <button type="button" className={ghost} onClick={() => window.print()}>Print or save as PDF</button>{" "}
      <button type="button" className={ghost} onClick={() => del(`housing/vaults/${id}`, onDeleted)}>Delete whole vault</button>
    </div>
  );
}

// ---- HS4 Sublet consent form ----

// CLIENT-REVIEW: the form wording is a placeholder until the client supplies the approved text.
export function ConsentForm({ apiBase }: { apiBase: string }) {
  const [f, setF] = useState({ landlord: "", tenant: "", subtenant: "", address: "", from: "", to: "", rent: "", deposit: "" });
  const [shown, setShown] = useState<ConsentInput | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  function make(e: React.FormEvent) {
    e.preventDefault();
    const { rent: _rent, ...names } = f;
    const input: ConsentInput = { ...names, rentPcm: poundsToPence(f.rent) ?? 0, deposit: poundsToPence(f.deposit) ?? 0 };
    const er = consentErrors(input);
    if (poundsToPence(f.rent) === null) er.rent = "Enter the monthly rent in pounds.";
    setErrs(er);
    setShown(Object.keys(er).length ? null : input);
  }
  const text = (k: keyof typeof f, label: string, type = "text") => (
    <label className="block text-sm font-semibold">{label}<input className={field} type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{errs[k] && <span role="alert" className="text-sm font-normal text-red-800">{errs[k]}</span>}</label>
  );
  return (
    <div className="space-y-4">
      <form onSubmit={make} className="grid gap-3 sm:grid-cols-2">
        {text("landlord", "Landlord or agent name")}{text("tenant", "Your name (current tenant)")}{text("subtenant", "Incoming subtenant name")}{text("address", "Property address")}
        {text("from", "Sublet from", "date")}{text("to", "Sublet to", "date")}{text("rent", "Monthly rent (pounds)")}{text("deposit", "Deposit (pounds, optional)")}
        <div className="sm:col-span-2"><button type="submit" className={btn}>Generate Sublet Consent Form</button></div>
      </form>
      {shown && (
        <div>
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-900">{consentText(shown)}</pre>
          <button type="button" className={`${ghost} mt-2`} onClick={() => window.print()}>Print or save as PDF</button>
        </div>
      )}
      <p className="text-sm text-slate-700">{TOOLS_DISCLAIMER}</p>
      <section aria-labelledby="passbook-h" className="space-y-3 border-t border-slate-200 pt-6">
        <h2 id="passbook-h" className="font-heading text-xl font-bold text-navy-shell">Collect both confirmations online</h2>
        <p className="text-slate-800">Save the form, then send the landlord and the subtenant their own private link. The date and time of each confirmation is kept here.</p>
        {shown || showSaved ? <Consents apiBase={apiBase} draft={shown} /> : <button type="button" className={ghost} onClick={() => setShowSaved(true)}>Open my saved forms</button>}
      </section>
    </div>
  );
}

// ---- HS5 heating cost estimator ----

// CLIENT-REVIEW: the figures are placeholders the client will confirm.
export function EnergyEstimator({ settings, epc }: { settings: EpcSettingsView | null; epc?: string | null }) {
  const [rating, setRating] = useState(epc ?? "C");
  const [area, setArea] = useState("50");
  if (!settings) return <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-slate-700">The estimator is not available right now.</p>;
  const est = heatingMonthly(rating, Number(area), settings);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">EPC rating<select className={field} value={rating} onChange={(e) => setRating(e.target.value)}>{EPC_RATINGS.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label className="text-sm font-semibold">Floor area (square metres)<input className={field} inputMode="numeric" value={area} onChange={(e) => setArea(e.target.value)} /></label>
      </div>
      <p aria-live="polite" className="text-lg font-semibold text-navy-shell">{est === null ? "Enter an area between 5 and 1000 square metres." : `About ${penceToPounds(est)} a month for heating`}</p>
      <p className="text-sm text-slate-700">Estimate only, based on typical figures for each EPC band. Real bills depend on how you use heating.</p>
    </div>
  );
}

// ---- HS5 emergency stay request ----

export function EmergencyRequest({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to ask for emergency help">{() => <Emergency apiBase={apiBase} />}</HubGate>;
}

function Emergency({ apiBase }: { apiBase: string }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await apiCall<{ ticket: string }>(apiBase, "housing/emergency", { body: { message: text } });
      setText("");
      setMsg(`Request sent as ${r.ticket}. The team will reply as soon as they can. If you are in danger, call 999.`);
    } catch (err) {
      setMsg(err instanceof ApiError ? `${err.message} ${Object.values(err.fieldErrors).join(" ")}` : "Could not send.");
    }
  }
  return (
    <form onSubmit={send} className="space-y-2">
      <label className="block text-sm font-semibold">Tell us your situation (do not include bank or ID numbers)<textarea className={`${field} min-h-28`} rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} required minLength={10} /></label>
      <button type="submit" className={btn}>Request Emergency Stay</button>
      {msg && <p role="status" className="text-sm text-slate-900">{msg}</p>}
    </form>
  );
}
