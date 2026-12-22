"use client";

import Qr from "@/components/card/Qr";
import { NEW_LABELS as T } from "@/lib/card-labels";
import type { PassSummary } from "@/lib/card-api";
import { passStatus, qrRefreshText, ukClock, ukDate } from "@/lib/pass-client";
import { LIVE_PASS } from "@/lib/pass-doc";
import { OFFLINE_NOTE, PASS_CHIPS } from "@/lib/pass-site-labels";

// The pass itself: level badge, name, member ID, district, UK clock and the rotating QR. It only draws the QR when
// `token` is set, and the parent clears the token the moment it expires, so a stale code is never shown.

type Props = {
  pass: PassSummary;
  /** Corrected clock (device time plus the server offset), ticked every second by the parent. */
  now: number;
  /** Null when there is no fresh token (loading, expired, offline). */
  token: string | null;
  secondsLeft: number;
  interval: number;
  /** Offline hides the refresh wording, the offline note is shown by the parent. */
  offline?: boolean;
};

function Ring({ left, total }: { left: number; total: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / total));
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true" className="shrink-0 -rotate-90">
      <circle cx="26" cy="26" r={r} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="4" />
      <circle cx="26" cy="26" r={r} fill="none" stroke="#5EEAD4" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
    </svg>
  );
}

export default function PassCard({ pass, now, token, secondsLeft, interval, offline }: Props) {
  const clock = ukClock(now);
  return (
    <article aria-label="Your BSD Privilege Pass" className="overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 to-teal-900 p-5 shadow-xl ring-1 ring-white/20 motion-safe:animate-rise">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold leading-snug text-white">{LIVE_PASS.card}</p>
        {token && <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-green-800">{LIVE_PASS.live}</span>}
      </div>
      <p className="mt-3 font-mono text-sm tabular-nums text-teal-50"><span className="sr-only">{T.clockLabel} </span>{ukDate(now)}, {clock.time} {clock.zone}</p>
      <div className="mt-4 flex items-center gap-3">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 font-heading font-bold text-white ring-1 ring-white/30">{pass.initials}</span>
        <div className="min-w-0">
          <h2 className="font-heading text-2xl font-bold leading-tight text-white">{pass.name}</h2>
          <p className="text-sm font-semibold text-white">Status: {passStatus(pass.badge)} <span className="font-normal text-teal-50">({pass.levelLabel})</span></p>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-teal-50">
        <div>
          <dt className="text-xs text-teal-50">{T.memberId}</dt>
          <dd className="font-mono text-sm font-semibold text-white">{pass.cardNumber}</dd>
        </div>
        <div>
          <dt className="text-xs text-teal-50">{T.postcodeArea}</dt>
          <dd className="font-mono text-sm font-semibold text-white">{pass.district}</dd>
        </div>
      </dl>
      <div className="mt-5">
        {token ? (
          <>
            <Qr text={token} label="Your pass QR code" />
            <div className="mt-3 flex items-center justify-center gap-3 text-sm text-white">
              <Ring left={secondsLeft} total={interval} />
              <span aria-hidden="true">
                {qrRefreshText(secondsLeft)}
              </span>
            </div>
          </>
        ) : (
          <div className="mx-auto flex aspect-square w-full max-w-[260px] items-center justify-center rounded-xl bg-white/10 p-4 text-center text-sm text-teal-50 ring-1 ring-white/20">
            {offline ? null : <span role="status">{T.refreshing}</span>}
          </div>
        )}
      </div>
      <ul role="list" aria-label="Pass security" className="mt-4 flex flex-wrap justify-center gap-2">
        {PASS_CHIPS.map((c) => (
          <li key={c} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25">
            {c}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-center text-xs text-teal-50">{OFFLINE_NOTE}</p>
    </article>
  );
}
