"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/components/hub/LangProvider";
import { t } from "@/lib/i18n";
import { PREVIEW, getSummary, type Summary } from "@/lib/my-bayconnect";

// Homepage Section 7: My BayConnect Preview (dashboard teaser). Signed-in members only: real counts from /me/summary.
// Signed out (or any error) renders nothing, the hero already offers sign in.

export default function MyBayConnectPreview({ apiBase }: { apiBase: string }) {
  const lang = useLang();
  const w = t(PREVIEW, lang);
  const [s, setS] = useState<Summary | null>(null);
  useEffect(() => {
    getSummary(apiBase).then(setS).catch(() => setS(null));
  }, [apiBase]);
  if (!s) return null;

  const rows: { label: string; value: string; href: string }[] = [
    { label: w.saved, value: String(s.saved), href: "/me?tab=saved" },
    { label: w.pass, value: s.pass ? w.passOn(s.pass.cardNumber) : w.passOff, href: "/me" },
    { label: w.alerts, value: String(s.alerts), href: "/me?tab=saved" },
    { label: w.notes, value: String(s.unread), href: "/me" },
    { label: w.apps(s.applications), value: "", href: "/me?tab=applications" },
    { label: w.msgs(s.messages), value: "", href: "/me?tab=applications" },
  ];
  return (
    <section aria-labelledby="mbc-preview" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h2 id="mbc-preview" className="font-heading text-2xl font-bold tracking-tight text-navy-shell dark:text-white">{w.title}</h2>
      <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <li key={r.label}>
            <Link href={r.href} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800">
              <span className="font-semibold text-navy-shell dark:text-slate-100">{r.label}</span>
              {r.value && <span className="font-heading text-lg font-bold text-top-bar dark:text-sky-300">{r.value}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/me" className="press mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell">{w.go}</Link>
    </section>
  );
}
