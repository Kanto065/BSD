"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { savePersona } from "@/lib/portal-api";
import { HERO, PERSONAS, type Persona, type Variant } from "@/lib/portal";
import { btnPrimary, useMember } from "./useMember";

// The two hero buttons: scroll to the checklist, and switch between Student, Newcomer and Family. The choice is saved on
// the account (User.persona) when signed in. The pathway page follows the choice.

const PATH: Record<Persona, string> = { STUDENT: "/portal/students", NEWCOMER: "/portal/newcomers", FAMILY: "/portal/newcomers" };

export default function PersonaSwitch({ apiBase, variant }: { apiBase: string; variant: Variant }) {
  const router = useRouter();
  const { member, view } = useMember(apiBase);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Persona | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const current = chosen ?? member?.persona ?? (variant === "gateway" ? null : variant);
  const label = PERSONAS.find((p) => p.value === current);

  useEffect(() => {
    if (!open) return;
    sheet.current?.querySelector<HTMLElement>("button")?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  async function pick(p: Persona) {
    setOpen(false);
    setChosen(p);
    setError(false);
    if (view !== "out") {
      try {
        await savePersona(apiBase, p);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } catch {
        setError(true);
        return;
      }
    }
    if (PATH[p] !== window.location.pathname) router.push(PATH[p]);
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <a href="#checklist" className={`${btnPrimary} !bg-teal-500 !text-navy-shell hover:!bg-teal-400`}>
          🚀 {HERO.primaryCta}
        </a>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-700 bg-slate-800/80 px-6 text-base font-semibold text-white touch-manipulation hover:bg-slate-800"
        >
          {label ? `${label.icon} ${label.label} view` : `🎓 ${HERO.switchCta}`} ▾
        </button>
      </div>
      <p className="mt-2 flex min-h-6 items-center gap-2 text-[11px] text-slate-300" aria-live="polite">
        <span aria-hidden="true">🔄</span> {HERO.remembered}
        {saved && <span className="rounded-full bg-green-500/20 px-2 py-0.5 font-semibold text-green-300 motion-safe:animate-swap-in">🔒 {HERO.saved} ✓</span>}
      </p>
      {view === "out" && chosen && <p className="text-xs text-slate-300">Sign in to save this choice to your account.</p>}
      {error && <p role="alert" className="text-sm text-red-300">Could not save your choice. Please try again.</p>}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setOpen(false)}>
          <div
            ref={sheet}
            role="dialog"
            aria-modal="true"
            aria-label={HERO.switchCta}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-8 text-slate-900 motion-safe:animate-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-heading text-lg font-bold text-navy-shell">{HERO.switchCta}</p>
            <ul role="list" className="mt-3 space-y-2">
              {PERSONAS.map((p) => (
                <li key={p.value}>
                  <button
                    type="button"
                    onClick={() => void pick(p.value)}
                    aria-pressed={current === p.value}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 text-left text-base font-semibold ${current === p.value ? "border-top-bar bg-teal-50 text-navy-shell" : "border-slate-200 text-slate-800 hover:bg-slate-50"}`}
                  >
                    <span aria-hidden="true">{p.icon}</span> {p.label}
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setOpen(false)} className="mt-3 min-h-12 w-full rounded-xl text-base font-semibold text-slate-700">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
