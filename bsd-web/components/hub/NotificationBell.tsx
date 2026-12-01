"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { publicApiBase } from "@/lib/api";
import { t } from "@/lib/i18n";
import { useLang } from "@/components/hub/LangProvider";
import { BELL, GROUP_LABEL, badgeText, getNotifications, groupNotifications, markRead, type Notification } from "@/lib/my-bayconnect";

// Global Notification Centre (Handoff Package 3.1). Reads /me/notifications on load (for the badge) and each time it
// opens. No realtime channel: modules write rows, the bell reads them. Signed out shows a sign in prompt.

type State = { kind: "loading" } | { kind: "out" } | { kind: "error" } | { kind: "in"; items: Notification[]; unread: number };

export default function NotificationBell({ triggerClass }: { triggerClass: string }) {
  const lang = useLang();
  const w = t(BELL, lang);
  const groups = t(GROUP_LABEL, lang);
  const dlg = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ kind: "loading" });
  const apiBase = publicApiBase();

  const load = useCallback(() => {
    getNotifications(apiBase)
      .then((r) => setState({ kind: "in", ...r }))
      .catch((e) => setState({ kind: e instanceof ApiError && e.status === 401 ? "out" : "error" }));
  }, [apiBase]);
  useEffect(load, [load]);

  async function read(ids?: string[]) {
    if (state.kind !== "in") return;
    const set = ids ? new Set(ids) : null;
    const now = new Date().toISOString();
    setState({ ...state, unread: ids ? Math.max(0, state.unread - ids.length) : 0, items: state.items.map((n) => (!set || set.has(n.id) ? { ...n, readAt: n.readAt ?? now } : n)) });
    try {
      const r = await markRead(apiBase, ids);
      setState((s) => (s.kind === "in" ? { ...s, unread: r.unread } : s));
    } catch {
      // The next open reloads the true state.
    }
  }

  const unread = state.kind === "in" ? state.unread : 0;
  const badge = badgeText(unread);

  return (
    <>
      <button
        type="button"
        aria-label={unread ? `${w.label}, ${w.unread(unread)}` : w.label}
        aria-haspopup="dialog"
        className={triggerClass}
        onClick={() => {
          dlg.current?.showModal();
          load();
        }}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {badge && <span aria-hidden="true" className="ml-0.5 rounded-full bg-red-600 px-1.5 text-[10px] font-bold leading-4 text-white">{badge}</span>}
      </button>
      <dialog
        ref={dlg}
        aria-labelledby="bell-title"
        onClick={(e) => e.target === dlg.current && dlg.current?.close()}
        className="sos-dialog m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 text-slate-900 dark:bg-slate-900 dark:text-slate-100 sm:m-auto sm:max-w-md sm:rounded-2xl"
      >
        <div className="max-h-[80dvh] overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="bell-title" className="font-heading text-lg font-bold text-navy-shell dark:text-white">{w.title}</h2>
            <div className="flex items-center">
              {state.kind === "in" && state.unread > 0 && (
                <button type="button" onClick={() => void read()} className="min-h-12 px-2 text-sm font-semibold text-top-bar underline underline-offset-2 dark:text-sky-300">{w.markAll}</button>
              )}
              <button type="button" aria-label={w.close} onClick={() => dlg.current?.close()} className="flex h-12 w-12 items-center justify-center rounded-full text-2xl hover:bg-slate-100 dark:hover:bg-slate-800">&times;</button>
            </div>
          </div>
          {state.kind === "loading" && <div aria-busy="true" className="mt-2 h-32 rounded-xl bg-slate-200/60 motion-safe:animate-pulse dark:bg-slate-700/60" />}
          {state.kind === "error" && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{w.error}</p>}
          {state.kind === "out" && (
            <p className="mt-2 text-slate-700 dark:text-slate-300">
              {w.signIn}.{" "}
              <Link href="/me" onClick={() => dlg.current?.close()} className="inline-flex min-h-12 items-center font-semibold text-top-bar underline dark:text-sky-300">{w.signInLink}</Link>
            </p>
          )}
          {state.kind === "in" && (
            <ul role="list" className="mt-1">
              {groupNotifications(state.items).map((g) => (
                <li key={g.group} className="border-b border-slate-200 py-2 dark:border-slate-700">
                  <h3 className="text-sm font-semibold">{groups[g.group]}</h3>
                  {g.items.length ? (
                    <ul role="list" className="mt-1 space-y-1">
                      {g.items.slice(0, 5).map((n) => {
                        const body = (
                          <>
                            <span className={`block text-sm ${n.readAt ? "font-normal" : "font-bold"}`}>{n.title}</span>
                            <span className="block text-sm text-slate-600 dark:text-slate-400">{n.body}</span>
                          </>
                        );
                        const cls = `block min-h-12 rounded-lg px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${n.readAt ? "" : "bg-sky-50 dark:bg-sky-950/40"}`;
                        return (
                          <li key={n.id}>
                            {n.href ? (
                              <a href={n.href} className={cls} onClick={() => !n.readAt && void read([n.id])}>{body}</a>
                            ) : (
                              <button type="button" className={`${cls} w-full text-left`} onClick={() => !n.readAt && void read([n.id])}>{body}</button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-600 dark:text-slate-400">{w.empty}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}
