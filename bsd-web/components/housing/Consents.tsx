"use client";

import { useCallback, useEffect, useState } from "react";
import HubGate from "@/components/housing/HubGate";
import { btnOutline, btnPrimary, card } from "@/components/hub/ui";
import { ApiError } from "@/lib/admin-session";
import { consentText, type ConsentInput } from "@/lib/housing-tools";
import { apiCall } from "@/lib/member-api";

// The Sublet Consent Passbook: a saved form, one private link for the landlord and one for the subtenant, and the date
// and time each of them confirmed.

export type StoredConsent = {
  landlord: string; tenant: string; subtenant: string; address: string; fromDate: string; toDate: string; rentPcmPence: number; depositPence: number;
  landlordConfirmedAt: string | null; subtenantConfirmedAt: string | null; createdAt: string;
};
type Own = StoredConsent & { id: string; landlordToken: string; subtenantToken: string };

export const storedText = (c: StoredConsent) =>
  consentText({ landlord: c.landlord, tenant: c.tenant, subtenant: c.subtenant, address: c.address, from: c.fromDate, to: c.toDate, rentPcm: c.rentPcmPence, deposit: c.depositPence });
export const stamp = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

export default function Consents({ apiBase, draft }: { apiBase: string; draft: ConsentInput | null }) {
  return <HubGate apiBase={apiBase} title="Sign in to save the form and collect both confirmations">{() => <Inner apiBase={apiBase} draft={draft} />}</HubGate>;
}

function Inner({ apiBase, draft }: { apiBase: string; draft: ConsentInput | null }) {
  const [items, setItems] = useState<Own[] | null>(null);
  const [note, setNote] = useState("");
  const [savedDraft, setSavedDraft] = useState<ConsentInput | null>(null);
  const load = useCallback(() => apiCall<{ items: Own[] }>(apiBase, "housing/consents").then((r) => setItems(r.items)).catch(() => setNote("Your saved forms could not be loaded.")), [apiBase]);
  useEffect(() => { void load(); }, [load]);

  async function save() {
    try {
      await apiCall(apiBase, "housing/consents", { body: draft });
      setSavedDraft(draft);
      setNote("Saved. Send each person their own link below.");
      await load();
    } catch (e) {
      setNote(e instanceof ApiError ? Object.values(e.fieldErrors)[0] ?? e.message : "Could not save the form. Please try again.");
    }
  }
  async function share(token: string, who: string) {
    const url = `${window.location.origin}/housing/sublet-consent/${token}`;
    try {
      if (typeof navigator.share === "function") await navigator.share({ title: "Permission to Sublet", url });
      else { await navigator.clipboard.writeText(url); setNote(`Link for the ${who} copied.`); }
    } catch { /* the share sheet was closed */ }
  }
  const Party = ({ who, at, token }: { who: "landlord" | "subtenant"; at: string | null; token: string }) => (
    <li className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
      <span className="text-sm text-slate-800"><span className="font-semibold capitalize">{who}</span>: {at ? `confirmed ${stamp(at)}` : "not confirmed yet"}</span>
      {!at && <button type="button" onClick={() => void share(token, who)} className={btnOutline}>Share {who} link</button>}
    </li>
  );
  return (
    <div className="space-y-4">
      {draft && draft !== savedDraft && <button type="button" onClick={() => void save()} className={btnPrimary}>Save and get confirmation links</button>}
      <p role="status" className="text-sm text-slate-800 empty:hidden">{note}</p>
      {items?.length === 0 && !draft && <p className={card}>You have no saved forms yet. Fill in the form above first.</p>}
      {items?.map((c) => (
        <section key={c.id} className={card}>
          <h3 className="font-semibold text-navy-shell">{c.address}</h3>
          <p className="text-sm text-slate-700">{c.subtenant}, {c.fromDate} to {c.toDate}</p>
          <ul role="list" className="mt-3 space-y-3">
            <Party who="landlord" at={c.landlordConfirmedAt} token={c.landlordToken} />
            <Party who="subtenant" at={c.subtenantConfirmedAt} token={c.subtenantToken} />
          </ul>
          <details className="mt-3"><summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-top-bar">View the form</summary><pre className="whitespace-pre-wrap text-sm text-slate-900">{storedText(c)}</pre></details>
          <button type="button" onClick={() => { if (window.confirm("Delete this form? Both links stop working.")) void apiCall(apiBase, `housing/consents/${c.id}`, { method: "DELETE" }).then(load).catch(() => setNote("Could not delete the form.")); }} className="press min-h-12 text-sm font-semibold text-red-800 underline">Delete</button>
        </section>
      ))}
    </div>
  );
}

export function ConfirmConsent({ apiBase, token }: { apiBase: string; token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (state === "done") return <p role="status" className="rounded-xl bg-green-50 p-4 font-semibold text-green-950 ring-1 ring-green-200">Thank you. Your confirmation is saved with today&apos;s date and time.</p>;
  return (
    <div>
      <button type="button" disabled={state === "busy"} className={btnPrimary} onClick={() => { setState("busy"); apiCall(apiBase, `housing/consent-links/${token}/confirm`, { body: {} }).then(() => setState("done")).catch(() => setState("error")); }}>{state === "busy" ? "Saving..." : "I have read this and I agree"}</button>
      {state === "error" && <p role="alert" className="mt-2 text-sm text-red-700">Could not save your confirmation. Please try again.</p>}
    </div>
  );
}
