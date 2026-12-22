"use client";

import { useEffect, useRef, useState } from "react";
import DealCard, { type Deal } from "@/components/card/DealCard";
import Qr from "@/components/card/Qr";
import { getPartners, PassApiError, revealCode, type OfferCode } from "@/lib/card-api";
import { COPIED, CONFLICT, NEW_LABELS as T, REVEAL } from "@/lib/card-labels";
import { copyText, mmss } from "@/lib/pass-client";
import { DEALS } from "@/lib/pass-doc";
import { ErrorLine, outlineBtn, solidBtn } from "./PassPanels";

// Partner offers under the pass. "Reveal Instant Discount Code" is for phone or online redemption: one single use
// code, valid 10 minutes, made by the API per member and offer.

function Reveal({ apiBase, device, offerId }: { apiBase: string; device: string; offerId: string }) {
  const [code, setCode] = useState<OfferCode | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const endsAt = useRef(0);

  useEffect(() => {
    if (!code) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [code]);

  async function reveal() {
    navigator.vibrate?.(15);
    setBusy(true);
    setError(null);
    try {
      const r = await revealCode(apiBase, device, offerId);
      endsAt.current = Date.now() + r.expiresInSeconds * 1000;
      setCode(r);
    } catch (e) {
      setError(e instanceof PassApiError && e.status === 409 ? CONFLICT : e instanceof PassApiError && e.status === 429 ? "You have asked for a lot of codes. Please try again later." : T.codeFailed);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!code) return;
    if (await copyText(code.code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  if (code && left > 0) {
    return (
      <div className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-slate-900 ring-1 ring-slate-200 motion-safe:animate-swap-in">
        <p className="select-all font-mono text-2xl font-bold tracking-wider">{code.code}</p>
        <p className="mt-1 text-sm text-slate-600">
          {T.codeValidFor} {mmss(left)}
        </p>
        <div className="mt-3"><Qr text={code.code} label="Your one time code" /></div>
        <button type="button" onClick={copy} className={`${solidBtn} mt-3`}>
          {T.copyCode}
        </button>
        <p role="status" className="mt-2 min-h-5 text-sm font-semibold text-teal-800">
          {copied ? COPIED : ""}
        </p>
      </div>
    );
  }
  return (
    <div className="mt-4">
      <button type="button" onClick={reveal} disabled={busy} className={`${solidBtn} min-h-12 w-full`}>
        {REVEAL}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function OfferRow({ p, apiBase, device, canReveal }: { p: Deal; apiBase: string; device: string | null; canReveal: boolean }) {
  return (
    <li>
      <DealCard deal={p} apiBase={apiBase} reveal={canReveal && device && p.offer?.id ? <Reveal apiBase={apiBase} device={device} offerId={p.offer.id} /> : <></>} />
    </li>
  );
}

export default function PassOffers({ apiBase, device, canReveal }: { apiBase: string; device: string | null; canReveal: boolean }) {
  const [items, setItems] = useState<Deal[]>([]);
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [state, setState] = useState<"loading" | "ok" | "failed">("loading");

  const query = DEALS.tabs[tab]!.query;
  async function more() {
    try {
      const r = await getPartners(apiBase, page + 1, query);
      setItems((x) => [...x, ...r.items]);
      setPage(r.page);
    } catch {
      setState("failed");
    }
  }

  // First page of the chosen tab. An answer for a tab that is no longer open is dropped.
  useEffect(() => {
    let alive = true;
    setState("loading");
    setItems([]);
    getPartners(apiBase, 1, query)
      .then((r) => {
        if (!alive) return;
        setItems(r.items);
        setPage(1);
        setPages(r.totalPages);
        setState("ok");
      })
      .catch(() => alive && setState("failed"));
    return () => {
      alive = false;
    };
  }, [apiBase, query]);

  return (
    <section aria-labelledby="offers-h" className="space-y-3">
      <h2 id="offers-h" className="font-heading text-lg font-semibold text-white">
        {DEALS.title}
      </h2>
      <p className="text-sm text-slate-300">{DEALS.tagline}</p>
      <div role="group" aria-label="Deals to show" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {DEALS.tabs.map((t, i) => (
          <button key={t.label} type="button" aria-pressed={tab === i} onClick={() => setTab(i)} className={`min-h-12 shrink-0 rounded-full px-4 text-sm font-semibold focus-visible:outline-white ${tab === i ? "bg-white text-slate-900" : "text-white ring-1 ring-white/30 hover:bg-white/10"}`}>{t.label}</button>
        ))}
      </div>
      {state === "loading" && <div className="h-20 motion-safe:animate-pulse rounded-2xl bg-white/10" aria-hidden="true" />}
      {state === "failed" && <ErrorLine>{T.loadFailed}</ErrorLine>}
      {state === "ok" && items.length === 0 && <p className="text-sm text-slate-300">{T.offersEmpty}</p>}
      <ul className="space-y-3">
        {items.map((p) => (
          <OfferRow key={p.slug} p={p} apiBase={apiBase} device={device} canReveal={canReveal} />
        ))}
      </ul>
      {state === "ok" && page < pages && (
        <button type="button" onClick={more} className={outlineBtn}>
          {T.moreOffers}
        </button>
      )}
    </section>
  );
}
