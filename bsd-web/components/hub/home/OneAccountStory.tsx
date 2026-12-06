"use client";

import { useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { Check, ShieldCheck } from "lucide-react";
import { useLang } from "@/components/hub/LangProvider";
import { HOME } from "@/lib/hub-home";
import { MODULES, SHORT, plain, type ModuleKey } from "@/components/hub/modules";
import { t } from "@/lib/i18n";

// "Why BayConnect?" told by scrolling: the section pins while a phone builds up, one step per third of the scroll.
// 1 One Account: a member card appears. 2 One Verification: the verified seal stamps onto it. 3 One Dashboard: every
// service opens from the same card. With reduced motion the section does not pin and nothing moves, only fades.

const KEYS = Object.keys(MODULES) as ModuleKey[];
const ease = [0.22, 1, 0.36, 1] as const;

function Phone({ step }: { step: number }) {
  const lang = useLang();
  return (
    <div className="relative mx-auto w-[260px] rounded-[40px] bg-navy-shell p-3 shadow-[0_40px_80px_-30px_rgb(15_23_42/0.55)] ring-1 ring-slate-900/10 sm:w-[300px]">
      <div className="relative h-[480px] overflow-hidden rounded-[30px] bg-canvas-light sm:h-[540px]">
        <div className="mx-auto mt-2 h-5 w-24 rounded-full bg-navy-shell" />
        {/* Member card */}
        <motion.div
          initial={false}
          animate={{ y: step >= 0 ? 0 : 40, opacity: 1 }}
          className="relative mx-4 mt-5 overflow-hidden rounded-2xl bg-[#0b3b5c] p-4 text-white"
        >
          <svg viewBox="0 0 200 40" className="absolute inset-x-0 bottom-0 h-10 w-full opacity-40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 22 Q25 12 50 22 T100 22 T150 22 T200 22 V40 H0Z" fill="#2dd4bf" />
          </svg>
          <div className="relative flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-white font-heading text-lg font-semibold text-navy-shell">B</span>
            <div>
              <p className="text-sm font-medium">BayConnect</p>
              <p className="font-mono text-xs text-slate-300">BC-SA1-0427</p>
            </div>
          </div>
          <div className="relative mt-6 flex items-end justify-between">
            <p className="text-xs text-slate-300">Swansea Bay</p>
            <AnimatePresence>
              {step >= 1 && (
                <motion.span
                  key="seal"
                  initial={{ scale: 2.2, opacity: 0, rotate: -18 }}
                  animate={{ scale: 1, opacity: 1, rotate: -8 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 18 }}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-400 px-2.5 py-1 text-xs font-semibold text-emerald-950"
                >
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {plain(t(HOME.why[3]!, lang))}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
        {/* Dashboard */}
        <ul role="list" className="mx-4 mt-5 grid grid-cols-3 gap-2.5">
          {KEYS.map((k, i) => {
            const m = MODULES[k];
            return (
              <motion.li
                key={k}
                initial={false}
                animate={step >= 2 ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0.18, scale: 0.92, y: 6 }}
                transition={{ duration: 0.35, delay: step >= 2 ? i * 0.035 : 0, ease }}
                className="flex flex-col items-center gap-1 rounded-xl bg-white py-2.5 ring-1 ring-slate-200"
              >
                <span className={`flex size-8 items-center justify-center rounded-lg ${m.tile}`}><m.Icon className="size-4" strokeWidth={1.75} aria-hidden="true" /></span>
                <span className="text-[11px] font-medium text-slate-700">{t(SHORT[k], lang)}</span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default function OneAccountStory() {
  const lang = useLang();
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(v < 0.33 ? 0 : v < 0.66 ? 1 : 2));
  const steps = HOME.why.slice(0, 3);
  const now = step;

  return (
    <MotionConfig reducedMotion="user">
    <section ref={ref} aria-labelledby="why-h" className="relative motion-safe:h-[260vh]">
      <div className={`overflow-hidden motion-safe:sticky motion-safe:top-0 motion-safe:flex motion-safe:min-h-[100dvh] motion-safe:items-center bg-white py-12 dark:bg-slate-950`}>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 id="why-h" className="font-heading text-sm font-medium text-top-bar dark:text-sky-300">{t(HOME.whyTitle, lang)}</h2>
            <ol className="relative mt-5 space-y-2 pl-6">
              <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-0.5 rounded-full bg-slate-200 dark:bg-slate-800" />
              <motion.span aria-hidden="true" style={{ scaleY: bar }} className="absolute bottom-2 left-0 top-2 w-0.5 origin-top rounded-full bg-teal-500" />
              {steps.map((s, i) => (
                <li key={s.en} className={`font-heading text-3xl font-semibold tracking-tight transition-colors duration-300 sm:text-5xl ${now === i ? "text-navy-shell dark:text-white" : "text-slate-300 dark:text-slate-700"}`}>
                  {t(s, lang)}
                </li>
              ))}
            </ol>
            <p className="mt-6 max-w-[48ch] text-slate-600 dark:text-slate-400">{t(HOME.statement, lang)}</p>
            <ul role="list" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              {HOME.why.slice(3).map((w) => <li key={w.en} className="inline-flex items-center gap-1.5"><Check className="size-4 text-teal-600" aria-hidden="true" />{plain(t(w, lang))}</li>)}
            </ul>
          </div>
          <Phone step={now} />
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}
