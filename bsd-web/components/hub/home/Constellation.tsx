"use client";

import { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { useLang } from "@/components/hub/LangProvider";
import { COMMUNITY, ESSENTIALS } from "@/lib/hub-home";
import { MODULES, SHORT, type ModuleKey } from "@/components/hub/modules";
import { t } from "@/lib/i18n";

// The hero picture of what BayConnect is: one account at the centre, every community service around it. Lines draw out
// from the core, then a small light travels each line to its module, so the idea reads before any text does.
// Each tile is a real link to its module. Reduced motion shows the finished picture with no travelling lights.

const CARDS = [...ESSENTIALS, ...COMMUNITY];
const C = 260; // centre of the 520 x 520 drawing
const R = 196; // ring radius
const ease = [0.22, 1, 0.36, 1] as const;

const node = (i: number) => {
  const a = (i / CARDS.length) * Math.PI * 2 - Math.PI / 2;
  // Rounded so the server and the browser print the same numbers (hydration).
  return { x: Math.round(C + R * Math.cos(a)), y: Math.round(C + R * Math.sin(a)) };
};
// A slight curve reads as a current rather than a spoke.
const path = (i: number) => {
  const { x, y } = node(i);
  const mx = Math.round((C + x) / 2 + (y - C) * 0.12);
  const my = Math.round((C + y) / 2 - (x - C) * 0.12);
  return `M${C},${C} Q${mx},${my} ${x},${y}`;
};

function Go({ href, className, children, ...rest }: { href: string; className: string; children: React.ReactNode } & React.HTMLAttributes<HTMLAnchorElement>) {
  return <a href={href} className={className} {...rest}>{children}</a>;
}

export default function Constellation() {
  const lang = useLang();
  const [on, setOn] = useState<string | null>(null);

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative mx-auto aspect-square w-full max-w-[340px] sm:max-w-[460px]">
      <svg viewBox="0 0 520 520" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="bc-core-glow">
            <stop offset="0%" stopColor="#5eead4" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R} fill="none" stroke="white" strokeOpacity="0.07" strokeDasharray="2 6" />
        <circle cx={C} cy={C} r={110} fill="url(#bc-core-glow)" />
        {CARDS.map((c, i) => {
          const hex = MODULES[c.key as ModuleKey].hex;
          const lit = on === c.key;
          return (
            <g key={c.key}>
              <motion.path
                d={path(i)}
                fill="none"
                stroke={hex}
                strokeWidth={lit ? 2.5 : 1.25}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: lit ? 1 : 0.45 }}
                transition={{ pathLength: { duration: 0.9, delay: 0.3 + i * 0.06, ease }, opacity: { duration: 0.25 } }}
              />
              {(
                <circle className="motion-reduce:hidden" r={lit ? 4.5 : 3} fill={hex}>
                  <animateMotion dur={`${2.6 + (i % 4) * 0.35}s`} begin={`${1.4 + i * 0.22}s`} repeatCount="indefinite" path={path(i)} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1" />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.8;1" dur={`${2.6 + (i % 4) * 0.35}s`} begin={`${1.4 + i * 0.22}s`} repeatCount="indefinite" />
                </circle>
              )}
            </g>
          );
        })}
        {(
          <circle className="motion-reduce:hidden" cx={C} cy={C} r={44} fill="none" stroke="#5eead4" strokeWidth="1.5">
            <animate attributeName="r" values="44;92" dur="3.2s" begin="1.2s" repeatCount="indefinite" />
            <animate attributeName="stroke-opacity" values="0.5;0" dur="3.2s" begin="1.2s" repeatCount="indefinite" />
          </circle>
        )}
      </svg>

      {/* The core: one account */}
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease }}
        style={{ x: "-50%", y: "-50%" }}
        className="absolute left-1/2 top-1/2 flex size-[72px] items-center justify-center rounded-[22px] bg-white font-heading text-3xl font-semibold text-navy-shell shadow-[0_12px_40px_-8px_rgb(94_234_212/0.45)] sm:size-[88px] sm:rounded-[26px] sm:text-4xl"
        aria-hidden="true"
      >
        B
      </motion.div>

      {/* The modules */}
      <ul role="list" className="absolute inset-0">
        {CARDS.map((c, i) => {
          const m = MODULES[c.key as ModuleKey];
          const { x, y } = node(i);
          return (
            <motion.li
              key={c.key}
              className="absolute"
              style={{ left: `${((x / 520) * 100).toFixed(2)}%`, top: `${((y / 520) * 100).toFixed(2)}%`, x: "-50%", y: "-50%" }}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.9 + i * 0.06, ease }}
            >
              <Go
                href={c.href}
                onMouseEnter={() => setOn(c.key)}
                onMouseLeave={() => setOn(null)}
                onFocus={() => setOn(c.key)}
                onBlur={() => setOn(null)}
                className="group relative flex flex-col items-center outline-none"
              >
                <span
                  className="flex size-10 items-center justify-center rounded-xl ring-1 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-white sm:size-12 sm:rounded-2xl"
                  style={{ background: `${m.hex}26`, color: m.hex, ["--tw-ring-color" as string]: `${m.hex}55` }}
                >
                  <m.Icon className="size-5 sm:size-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="absolute left-1/2 top-full mt-1.5 hidden -translate-x-1/2 whitespace-nowrap text-xs font-medium text-slate-300 group-hover:text-white sm:block">{t(SHORT[c.key as ModuleKey], lang)}</span>
                <span className="sr-only sm:hidden">{t(SHORT[c.key as ModuleKey], lang)}</span>
              </Go>
            </motion.li>
          );
        })}
      </ul>
    </div>
    </MotionConfig>
  );
}
